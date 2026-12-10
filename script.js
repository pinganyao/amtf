// Smooth scrolling for in-page anchor links (delegated so it persists across language swaps)
document.addEventListener('click', (event) => {
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const href = anchor.getAttribute('href');
    if (!href || href.length < 2) return;
    const target = document.querySelector(href);
    if (target) {
        event.preventDefault();
        target.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
    }
});

const mobileMenuMedia = window.matchMedia('(max-width: 968px)');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const navLabels = {
    en: {
        openMenu: 'Open menu',
        closeMenu: 'Close menu',
        backToMain: 'Back to main menu'
    },
    el: {
        openMenu: 'Άνοιγμα μενού',
        closeMenu: 'Κλείσιμο μενού',
        backToMain: 'Επιστροφή στο κύριο μενού'
    }
};

function getCurrentLang() {
    return document.documentElement.lang === 'el' ? 'el' : 'en';
}

function getNavStrings() {
    return navLabels[getCurrentLang()] || navLabels.en;
}

let activeNavController = null;

function initNavbars() {
    document.querySelectorAll('.navbar').forEach(navbar => {
        if (navbar.dataset.navBound === 'true') return;
        navbar.dataset.navBound = 'true';

        const toggle = navbar.querySelector('.nav-toggle');
        const menu = navbar.querySelector('.nav-menu');
        if (!toggle || !menu) return;

        menu.id = 'primary-navigation';
        toggle.setAttribute('aria-controls', menu.id);
        let currentSection = null;

        function leaveSection() {
            if (!currentSection) return;
            currentSection.setAttribute('aria-expanded', 'false');
            if (currentSection.dataset.origAriaLabel) {
                currentSection.setAttribute('aria-label', currentSection.dataset.origAriaLabel);
            } else {
                currentSection.removeAttribute('aria-label');
            }
            currentSection = null;
            menu.scrollTop = 0;
        }

        function setOpen(open) {
            leaveSection();
            navbar.classList.toggle('is-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            const labels = getNavStrings();
            toggle.setAttribute('aria-label', open ? labels.closeMenu : labels.openMenu);
            document.body.style.overflow = open ? 'hidden' : '';
            menu.scrollTop = 0;
        }

        activeNavController = {
            navbar,
            toggle,
            getCurrentSection: () => currentSection,
            leaveSection,
            setOpen
        };

        toggle.addEventListener('click', () => setOpen(!navbar.classList.contains('is-open')));

        menu.querySelectorAll('.nav-link--submenu').forEach((button, index) => {
            const submenu = button.nextElementSibling;
            if (!submenu) return;
            submenu.id = `nav-submenu-${index + 1}`;
            button.setAttribute('aria-controls', submenu.id);
            button.setAttribute('aria-expanded', 'false');
            if (button.hasAttribute('aria-label')) {
                button.dataset.origAriaLabel = button.getAttribute('aria-label');
            }
            button.addEventListener('click', () => {
                if (!mobileMenuMedia.matches) return;
                if (currentSection) {
                    leaveSection();
                } else {
                    currentSection = button;
                    button.setAttribute('aria-expanded', 'true');
                    button.setAttribute('aria-label', getNavStrings().backToMain);
                    menu.scrollTop = 0;
                }
                button.focus();
            });
        });

        menu.addEventListener('click', event => {
            if (event.target.closest('a') && navbar.classList.contains('is-open')) {
                setOpen(false);
                toggle.focus();
            }
        });
    });
}

document.addEventListener('keydown', event => {
    if (!activeNavController) return;
    const { navbar, toggle, getCurrentSection, leaveSection, setOpen } = activeNavController;
    if (!navbar.isConnected || !navbar.classList.contains('is-open')) return;

    if (event.key === 'Escape') {
        const currentSection = getCurrentSection();
        if (currentSection) {
            currentSection.focus();
            leaveSection();
        } else {
            setOpen(false);
            toggle.focus();
        }
    } else if (event.key === 'Tab') {
        const controls = Array.from(navbar.querySelectorAll('a, button'))
            .filter(control => control.getClientRects().length);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }
});

mobileMenuMedia.addEventListener('change', () => {
    if (!mobileMenuMedia.matches && activeNavController && activeNavController.navbar.classList.contains('is-open')) {
        activeNavController.setOpen(false);
    }
});

// Add scroll effect to navbar (only for non-hero navbars)
function syncNavbarScrollState() {
    const navbar = document.querySelector('.navbar:not(.hero .navbar)');
    if (navbar) {
        navbar.classList.toggle('is-scrolled', window.pageYOffset > 100);
    }
}

window.addEventListener('scroll', syncNavbarScrollState, { passive: true });

// Scroll reveal - self-controlled animated experience
const scrollRevealOptions = {
    threshold: 0.08,
    rootMargin: '0px 0px -60px 0px'
};

const scrollRevealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
        }
    });
}, scrollRevealOptions);

function initScrollReveal(preserveVisible) {
    const revealEls = document.querySelectorAll('.scroll-reveal, .scroll-reveal--fade, .scroll-reveal--scale, .scroll-reveal-stagger');
    if (prefersReducedMotion) {
        revealEls.forEach(el => el.classList.add('is-visible'));
    } else {
        revealEls.forEach(el => {
            if (preserveVisible && el.getBoundingClientRect().top < window.innerHeight) {
                el.classList.add('is-visible');
            } else {
                scrollRevealObserver.observe(el);
            }
        });
    }

    // Legacy: founder-card, info-card, contact-item, event-card (if not already using scroll-reveal)
    document.querySelectorAll('.founder-card, .info-card, .contact-item, .event-card').forEach(el => {
        if (!el.classList.contains('scroll-reveal') && !el.classList.contains('is-visible')) {
            if (preserveVisible && el.getBoundingClientRect().top < window.innerHeight) {
                return;
            }
            el.style.opacity = '0';
            el.style.transform = 'translateY(30px)';
            el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
            const legacyObserver = new IntersectionObserver((entries) => {
                entries.forEach(e => {
                    if (e.isIntersecting) {
                        e.target.style.opacity = '1';
                        e.target.style.transform = 'translateY(0)';
                    }
                });
            }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
            legacyObserver.observe(el);
        }
    });
}

// Gallery initialization (persists image order across language swaps)
let galleryImageOrder = null;
const GALLERY_IMAGES = [
    'IMG_0405', 'IMG_0409', 'IMG_0413', 'IMG_0419', 'IMG_0440 2', 'IMG_0443', 'IMG_0445', 'IMG_0454', 'IMG_0455',
    'IMG_0463', 'IMG_0467', 'IMG_0475', 'IMG_0485', 'IMG_0487', 'IMG_0489', 'IMG_0499', 'IMG_0510', 'IMG_0513', 'IMG_0517',
    'IMG_0530', 'IMG_0531', 'IMG_0532', 'IMG_0533', 'IMG_0535', 'IMG_0542', 'IMG_0543', 'IMG_0547', 'IMG_0555', 'IMG_0560',
    'IMG_0563', 'IMG_0565', 'IMG_0567', 'IMG_0572', 'IMG_0573', 'IMG_0581', 'IMG_0582', 'IMG_0587', 'IMG_0588', 'IMG_0589',
    'IMG_0590', 'IMG_0602', 'IMG_0610', 'IMG_0614', 'IMG_0617', 'IMG_0630', 'IMG_0633', 'IMG_0635', 'IMG_0640', 'IMG_0644',
    'IMG_0645', 'IMG_0648', 'IMG_0651', 'IMG_0656', 'IMG_0657', 'IMG_0662', 'IMG_0667', 'IMG_0670', 'IMG_0671', 'IMG_0672',
    'IMG_0675', 'IMG_0678', 'IMG_0682', 'IMG_0685', 'IMG_0688', 'IMG_0690', 'IMG_0693', 'IMG_0694', 'IMG_0695', 'IMG_0696',
    'IMG_0704', 'IMG_0705', 'IMG_0735', 'IMG_0736', 'IMG_0737', 'IMG_0740', 'IMG_0753'
];

let closeActiveLightbox = null;

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && closeActiveLightbox) {
        closeActiveLightbox();
    }
});

function initGallery() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;

    if (!galleryImageOrder) {
        galleryImageOrder = GALLERY_IMAGES.slice();
        for (let i = galleryImageOrder.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = galleryImageOrder[i];
            galleryImageOrder[i] = galleryImageOrder[j];
            galleryImageOrder[j] = tmp;
        }
    }

    const photoAlt = grid.getAttribute('data-photo-alt') || 'Photo from AMTF 2025';
    grid.textContent = '';

    galleryImageOrder.forEach((base) => {
        const fullSrc = '/gallery/' + encodeURIComponent(base + '.JPG');
        const thumbSrc = '/gallery/thumbs/' + encodeURIComponent(base + '.jpg');
        const a = document.createElement('a');
        a.href = fullSrc;
        a.className = 'gallery-item';
        a.setAttribute('data-lightbox', '');
        const img = document.createElement('img');
        img.src = thumbSrc;
        img.alt = photoAlt;
        img.loading = 'lazy';
        a.appendChild(img);
        grid.appendChild(a);
    });

    const lightbox = document.getElementById('gallery-lightbox');
    const lightboxImg = lightbox && lightbox.querySelector('.gallery-lightbox-img');
    const closeBtn = lightbox && lightbox.querySelector('.gallery-lightbox-close');
    let lastTrigger = null;
    if (!lightbox || !lightboxImg) return;

    function openLightbox(src, altText) {
        lightboxImg.classList.add('gallery-lightbox-img--loading');
        lightboxImg.src = src;
        lightboxImg.alt = altText || photoAlt;
        lightboxImg.onload = () => lightboxImg.classList.remove('gallery-lightbox-img--loading');
        lightbox.removeAttribute('inert');
        lightbox.setAttribute('aria-hidden', 'false');
        lightbox.classList.add('gallery-lightbox--open');
        document.body.style.overflow = 'hidden';
        if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
        if (!lightbox.classList.contains('gallery-lightbox--open')) return;
        lightbox.setAttribute('aria-hidden', 'true');
        lightbox.setAttribute('inert', '');
        lightbox.classList.remove('gallery-lightbox--open');
        document.body.style.overflow = '';
        if (lastTrigger) lastTrigger.focus();
    }

    closeActiveLightbox = closeLightbox;

    grid.querySelectorAll('[data-lightbox]').forEach((link) => {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            lastTrigger = this;
            const thumbImg = this.querySelector('img');
            openLightbox(this.getAttribute('href'), thumbImg ? thumbImg.alt : photoAlt);
        });
    });

    if (closeBtn) closeBtn.addEventListener('click', closeLightbox);
    lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) closeLightbox();
    });
}

// No-reload language switching
const pageHtmlCache = new Map();
let languageSwapInFlight = null;

function cacheKeyForUrl(urlObj) {
    return urlObj.pathname.replace(/\/+$/, '') || '/';
}

function syncHeadFromDoc(nextDoc) {
    document.documentElement.lang = nextDoc.documentElement.lang || 'en';
    document.title = nextDoc.title;

    const head = document.head;

    // Update meta description, Open Graph, and Twitter tags
    const metaSelectors = [
        'meta[name="description"]',
        'meta[property^="og:"]',
        'meta[name^="twitter:"]'
    ];
    metaSelectors.forEach((selector) => {
        head.querySelectorAll(selector).forEach((el) => el.remove());
        nextDoc.head.querySelectorAll(selector).forEach((el) => {
            head.appendChild(document.importNode(el, true));
        });
    });

    // Update canonical and hreflang alternates
    head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    nextDoc.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]').forEach((el) => {
        head.appendChild(document.importNode(el, true));
    });

    // Update structured data
    head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => el.remove());
    nextDoc.head.querySelectorAll('script[type="application/ld+json"]').forEach((el) => {
        head.appendChild(document.importNode(el, true));
    });
}

function captureFormState() {
    const form = document.getElementById('form');
    if (!form) return null;
    const state = {};
    form.querySelectorAll('input[id], textarea[id], select[id]').forEach((field) => {
        state[field.id] = field.value;
    });
    return state;
}

function restoreFormState(state) {
    if (!state) return;
    Object.keys(state).forEach((id) => {
        const field = document.getElementById(id);
        if (field) field.value = state[id];
    });
}

async function swapPageLanguage(targetUrl, pushHistory) {
    const nextUrl = new URL(targetUrl, window.location.origin);
    const currentKey = cacheKeyForUrl(window.location);
    const nextKey = cacheKeyForUrl(nextUrl);

    if (!pageHtmlCache.has(currentKey)) {
        pageHtmlCache.set(currentKey, '<!DOCTYPE html>\n' + document.documentElement.outerHTML);
    }

    if (languageSwapInFlight) {
        languageSwapInFlight.abort();
    }
    const controller = new AbortController();
    languageSwapInFlight = controller;

    try {
        let html = pageHtmlCache.get(nextKey);
        if (!html) {
            const response = await fetch(nextUrl.pathname, {
                signal: controller.signal,
                headers: { 'X-Requested-With': 'amtf-lang-switch' }
            });
            if (!response.ok) {
                window.location.href = nextUrl.href;
                return;
            }
            html = await response.text();
            pageHtmlCache.set(nextKey, html);
        }

        const nextDoc = new DOMParser().parseFromString(html, 'text/html');
        const nextMain = nextDoc.querySelector('main');
        const currentMain = document.querySelector('main');
        if (!nextMain || !currentMain) {
            window.location.href = nextUrl.href;
            return;
        }

        const scrollY = window.scrollY;
        const formState = captureFormState();

        // Close mobile menu cleanly before swapping DOM
        if (activeNavController && activeNavController.navbar.classList.contains('is-open')) {
            activeNavController.setOpen(false);
        }

        syncHeadFromDoc(nextDoc);

        // Swap top-level navbar if present outside <main>
        const currentTopNav = document.querySelector('body > nav.navbar');
        const nextTopNav = nextDoc.querySelector('body > nav.navbar');
        if (currentTopNav && nextTopNav) {
            currentTopNav.replaceWith(document.importNode(nextTopNav, true));
        }

        // Swap <main>
        currentMain.replaceWith(document.importNode(nextMain, true));

        // Swap <footer>
        const currentFooter = document.querySelector('footer.footer');
        const nextFooter = nextDoc.querySelector('footer.footer');
        if (currentFooter && nextFooter) {
            currentFooter.replaceWith(document.importNode(nextFooter, true));
        }

        restoreFormState(formState);
        initNavbars();
        syncNavbarScrollState();
        initScrollReveal(true);
        initGallery();

        if (pushHistory) {
            history.pushState({ amtfLangSwap: true }, '', nextUrl.pathname + nextUrl.search + nextUrl.hash);
        }

        window.scrollTo(0, scrollY);

        if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }
    } catch (err) {
        if (err && err.name === 'AbortError') return;
        window.location.href = nextUrl.href;
    } finally {
        if (languageSwapInFlight === controller) {
            languageSwapInFlight = null;
        }
    }
}

document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-lang-switch] a[hreflang]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;

    event.preventDefault();

    const targetLang = link.getAttribute('hreflang');
    if (document.body.classList.contains('error-layout') && typeof window.amtfApply404Lang === 'function') {
        window.amtfApply404Lang(targetLang);
        if (activeNavController && activeNavController.navbar.classList.contains('is-open')) {
            activeNavController.setOpen(false);
        }
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }
        return;
    }

    if (targetLang === getCurrentLang()) {
        if (activeNavController && activeNavController.navbar.classList.contains('is-open')) {
            activeNavController.setOpen(false);
        }
        if (document.activeElement && typeof document.activeElement.blur === 'function') {
            document.activeElement.blur();
        }
        return;
    }

    const targetUrl = new URL(link.getAttribute('href'), window.location.origin);
    targetUrl.hash = window.location.hash;
    swapPageLanguage(targetUrl.href, true);
});

window.addEventListener('popstate', () => {
    if (document.body.classList.contains('error-layout')) return;
    const pathLang = window.location.pathname.startsWith('/el') ? 'el' : 'en';
    if (pathLang !== getCurrentLang()) {
        swapPageLanguage(window.location.href, false);
    }
});

// Initialize on load
initNavbars();
syncNavbarScrollState();
document.addEventListener('DOMContentLoaded', () => {
    initScrollReveal(false);
    initGallery();
});
