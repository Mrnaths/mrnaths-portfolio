
import supabase from "./supabase.js";

/* ==========================================
   MR NATHS CONCEPT - MAIN WEBSITE SCRIPT
   Portfolio + Social Sharing + Supabase
========================================== */

/* ==========================================
   DOM ELEMENTS
========================================== */

const gallery = document.getElementById("gallery");
const menuToggle = document.getElementById("menuToggle");
const navMenu = document.getElementById("navMenu");

const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const closeLightbox = document.getElementById("closeLightbox");

const contactForm = document.getElementById("contactForm");
const contactStatus = document.getElementById("contactStatus");

const servicesGrid = document.getElementById("servicesGrid");
const testimonialsGrid = document.getElementById("testimonialsGrid");

const scrollTop = document.getElementById("scrollTop");

let allProjects = [];
let heroSlideTimer = null;

/* ==========================================
   GENERAL HELPERS
========================================== */

function getElement(id) {
    return document.getElementById(id);
}

function setText(id, value) {
    const element = getElement(id);

    if (element && value !== null && value !== undefined) {
        element.textContent = value;
    }
}

function setImage(id, url, alt = "") {
    const image = getElement(id);

    if (!image || !url) return;

    image.src = url;
    image.alt = alt;

    image.onerror = () => {
        console.error("Image failed to load:", url);
    };
}

function setLink(id, url) {
    const element = getElement(id);

    if (!element) return;

    if (url && String(url).trim()) {
        element.href = url;
        element.style.display = "";
    } else {
        element.removeAttribute("href");
        element.style.display = "none";
    }
}

function refreshAOS() {
    try {
        if (window.AOS) {
            window.AOS.refresh();
        }
    } catch (error) {
        console.warn("AOS refresh failed:", error);
    }
}

function normalizeCategory(category) {
    if (!category) return "Other";

    const value = String(category).trim().toLowerCase();

    const categories = {
        "branding": "Branding",
        "brand identity": "Branding",
        "logo": "Logo Design",
        "logo design": "Logo Design",
        "print": "Print Design",
        "print design": "Print Design",
        "social media": "Social Media",
        "social media design": "Social Media",
        "advertising": "Advertising",
        "advertisement": "Advertising"
    };

    return categories[value] || String(category).trim();
}

/* ==========================================
   MOBILE NAVIGATION
========================================== */

function initializeNavigation() {
    if (!menuToggle || !navMenu) return;

    menuToggle.addEventListener("click", () => {
        navMenu.classList.toggle("active");
        menuToggle.classList.toggle("active");
    });

    navMenu.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navMenu.classList.remove("active");
            menuToggle.classList.remove("active");
        });
    });

    const navLinks = document.querySelectorAll(
        "#navMenu a[href^='#']"
    );

    navLinks.forEach(link => {
        link.addEventListener("click", () => {
            navLinks.forEach(item => item.classList.remove("active"));
            link.classList.add("active");
        });
    });
}

/* ==========================================
   LIGHTBOX / IMAGE PREVIEW
========================================== */

function openLightbox(imageUrl, alt = "Portfolio Preview") {
    if (!lightbox || !lightboxImage || !imageUrl) return;

    lightboxImage.src = imageUrl;
    lightboxImage.alt = alt;

    lightbox.style.display = "flex";
    document.body.style.overflow = "hidden";
}

function closeImagePreview() {
    if (!lightbox) return;

    lightbox.style.display = "none";
    document.body.style.overflow = "";

    if (lightboxImage) {
        lightboxImage.src = "";
    }
}

function initializeLightbox() {
    if (closeLightbox) {
        closeLightbox.addEventListener("click", closeImagePreview);
    }

    if (lightbox) {
        lightbox.addEventListener("click", event => {
            if (event.target === lightbox) {
                closeImagePreview();
            }
        });
    }

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeImagePreview();
        }
    });
}

/* ==========================================
   HERO IMAGE SLIDESHOW
========================================== */

function initializeHeroSlideshow(profile) {
    try {
        const hero = document.querySelector(".hero");

        if (!hero || !profile) return;

        const heroImages = [
            profile.hero_bg_1,
            profile.hero_bg_2,
            profile.hero_bg_3,
            profile.hero_bg_4
        ].filter(url => {
            return typeof url === "string" && url.trim() !== "";
        });

        if (heroImages.length === 0) {
            console.warn("No hero slideshow images found.");
            return;
        }

        if (heroSlideTimer) {
            clearInterval(heroSlideTimer);
            heroSlideTimer = null;
        }

        let slideshow = hero.querySelector(".hero-slideshow");

        if (!slideshow) {
            slideshow = document.createElement("div");
            slideshow.className = "hero-slideshow";
            slideshow.setAttribute("aria-hidden", "true");

            hero.prepend(slideshow);
        }

        if (!document.getElementById("hero-slideshow-styles")) {
            const style = document.createElement("style");

            style.id = "hero-slideshow-styles";

            style.textContent = `
                .hero {
                    position: relative;
                    isolation: isolate;
                    overflow: hidden;
                }

                .hero-slideshow {
                    position: absolute;
                    inset: 0;
                    z-index: -1;
                    overflow: hidden;
                    pointer-events: none;
                }

                .hero-slide {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    background-size: cover;
                    background-position: center;
                    background-repeat: no-repeat;
                    opacity: 0;
                    transition: opacity 1.5s ease-in-out;
                }

                .hero-slide.active {
                    opacity: 1;
                }

                @media (prefers-reduced-motion: reduce) {
                    .hero-slide {
                        transition: none;
                    }
                }
            `;

            document.head.appendChild(style);
        }

        slideshow.innerHTML = "";

        const slides = heroImages.map((url, index) => {
            const slide = document.createElement("div");

            slide.className = "hero-slide";
            slide.style.backgroundImage = `url("${url.replace(/"/g, '\\"')}")`;

            if (index === 0) {
                slide.classList.add("active");
            }

            slideshow.appendChild(slide);

            return slide;
        });

        if (slides.length < 2) return;

        const savedDuration = Number(profile.hero_bg_duration);

        const duration = Number.isFinite(savedDuration)
            ? Math.max(3, Math.min(savedDuration, 60))
            : 6;

        let currentSlide = 0;

        heroSlideTimer = setInterval(() => {
            slides[currentSlide].classList.remove("active");

            currentSlide = (currentSlide + 1) % slides.length;

            slides[currentSlide].classList.add("active");
        }, duration * 1000);

    } catch (error) {
        console.error("Hero slideshow error:", error);
    }
}

/* ==========================================
   PORTFOLIO SOCIAL MEDIA SHARING
========================================== */

function getPortfolioShareUrl() {
    return window.location.href.split("#")[0];
}

/* Download image as a file for devices
   that do not support direct image sharing. */

async function downloadPortfolioImage(project) {
    try {
        const response = await fetch(project.image);

        if (!response.ok) {
            throw new Error("Image download failed.");
        }

        const blob = await response.blob();

        const mimeType = blob.type || "image/jpeg";

        const extension = mimeType.includes("png")
            ? "png"
            : mimeType.includes("webp")
                ? "webp"
                : "jpg";

        const imageFile = new File(
            [blob],
            `${(project.title || "Mr-Naths-Design")
                .replace(/[^a-z0-9]/gi, "-")}.${extension}`,
            { type: mimeType }
        );

        const temporaryUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = temporaryUrl;
        link.download = imageFile.name;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => {
            URL.revokeObjectURL(temporaryUrl);
        }, 2000);

    } catch (error) {
        console.error("Image download error:", error);

        window.open(project.image, "_blank");
    }
}

/* Create social sharing panel. */

function openShareLinks(project) {
    const imageUrl = project.image;
    const websiteUrl = getPortfolioShareUrl();

    const title = project.title || "Mr Naths Concept Design";

    const shareText =
        `Check out this design: ${title} by Mr Naths Concept.`;

    const encodedText = encodeURIComponent(
        `${shareText}\n${imageUrl}\n${websiteUrl}`
    );

    const encodedImage = encodeURIComponent(imageUrl);

    const links = [
        {
            name: "WhatsApp",
            url: `https://wa.me/?text=${encodedText}`
        },
        {
            name: "Facebook",
            url: `https://www.facebook.com/sharer/sharer.php?u=${encodedImage}`
        },
        {
            name: "Telegram",
            url: `https://t.me/share/url?url=${encodedImage}&text=${encodeURIComponent(shareText)}`
        },
        {
            name: "X (Twitter)",
            url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodedImage}`
        },
        {
            name: "LinkedIn",
            url: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedImage}`
        },
        {
            name: "Pinterest",
            url: `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(websiteUrl)}&media=${encodedImage}&description=${encodeURIComponent(shareText)}`
        }
    ];

    const panel = document.createElement("div");

    panel.className = "portfolio-share-panel";

    const heading = document.createElement("div");
    heading.className = "share-panel-heading";

    const headingText = document.createElement("strong");
    headingText.textContent = "Share This Design";

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "share-close";
    closeButton.textContent = "×";
    closeButton.setAttribute("aria-label", "Close sharing panel");

    closeButton.addEventListener("click", () => {
        panel.remove();
    });

    heading.appendChild(headingText);
    heading.appendChild(closeButton);

    panel.appendChild(heading);

    const socialLinks = document.createElement("div");
    socialLinks.className = "share-panel-links";

    links.forEach(item => {
        const link = document.createElement("a");

        link.href = item.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = item.name;

        socialLinks.appendChild(link);
    });

    panel.appendChild(socialLinks);

    const note = document.createElement("p");
    note.className = "share-note";
    note.textContent =
        "For Instagram and TikTok, use your phone's sharing menu or download the image and upload it directly.";

    panel.appendChild(note);

    const downloadButton = document.createElement("button");
    downloadButton.type = "button";
    downloadButton.className = "download-share-image";
    downloadButton.textContent = "Download Design Image";

    downloadButton.addEventListener("click", () => {
        downloadPortfolioImage(project);
    });

    panel.appendChild(downloadButton);

    const copyButton = document.createElement("button");
    copyButton.type = "button";
    copyButton.className = "copy-share-link";
    copyButton.textContent = "Copy Portfolio Link";

    copyButton.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(websiteUrl);
            copyButton.textContent = "Link Copied!";
        } catch (error) {
            window.prompt("Copy this portfolio link:", websiteUrl);
        }
    });

    panel.appendChild(copyButton);

    return panel;
}

/* Share actual portfolio image. */

async function shareProject(project, card) {
    if (!project.image) {
        alert("This portfolio image is unavailable.");
        return;
    }

    const title = project.title || "Mr Naths Concept Design";
    const websiteUrl = getPortfolioShareUrl();

    const shareText =
        `${title} by Mr Naths Concept.\nVisit: ${websiteUrl}`;

    try {
        if (navigator.share && navigator.canShare) {
            const response = await fetch(project.image);

            if (!response.ok) {
                throw new Error("Unable to retrieve portfolio image.");
            }

            const blob = await response.blob();

            const mimeType = blob.type || "image/jpeg";

            const extension = mimeType.includes("png")
                ? "png"
                : mimeType.includes("webp")
                    ? "webp"
                    : "jpg";

            const file = new File(
                [blob],
                `${title.replace(/[^a-z0-9]/gi, "-")}.${extension}`,
                { type: mimeType }
            );

            if (navigator.canShare({ files: [file] })) {
                await navigator.share({
                    title,
                    text: shareText,
                    files: [file]
                });

                return;
            }

            await navigator.share({
                title,
                text: `${shareText}\nImage: ${project.image}`,
                url: project.image
            });

            return;
        }

    } catch (error) {
        if (error.name === "AbortError") return;

        console.warn("Native sharing unavailable:", error);
    }

    document.querySelectorAll(".portfolio-share-panel").forEach(panel => {
        panel.remove();
    });

    card.appendChild(openShareLinks(project));
}

/* ==========================================
   PORTFOLIO IMAGE CARD
========================================== */

function createProjectCard(project) {
    const card = document.createElement("div");
    card.className = "portfolio-card";

    const image = document.createElement("img");

    image.src = project.image || "";
    image.alt = project.title || "Portfolio Design";
    image.loading = "lazy";

    image.onerror = () => {
        console.error("Portfolio image failed:", project.image);
        image.style.display = "none";
        card.classList.add("image-error");
    };

    image.addEventListener("click", () => {
        openLightbox(project.image, project.title);
    });

    const details = document.createElement("div");
    details.className = "portfolio-info";

    const title = document.createElement("h3");
    title.textContent = project.title || "Untitled Design";

    const description = document.createElement("p");
    description.textContent = project.description || "";

    details.appendChild(title);

    if (project.description) {
        details.appendChild(description);
    }

    const shareButton = document.createElement("button");

    shareButton.type = "button";
    shareButton.className = "portfolio-share-btn";

    shareButton.innerHTML = `
        <i class="fa-solid fa-share-nodes"></i>
        Share Design
    `;

    shareButton.setAttribute(
        "aria-label",
        `Share ${project.title || "portfolio design"}`
    );

    shareButton.addEventListener("click", () => {
        shareProject(project, card);
    });

    details.appendChild(shareButton);

    card.appendChild(image);
    card.appendChild(details);

    return card;
}

/* ==========================================
   PORTFOLIO CATEGORY SECTION
   One featured design initially.
   Remaining designs expand on demand.
========================================== */

function createPortfolioCategory(categoryName, projects) {
    const section = document.createElement("section");
    section.className = "portfolio-category";

    const heading = document.createElement("div");
    heading.className = "category-header";

    const title = document.createElement("h3");
    title.className = "category-title";
    title.textContent = categoryName;

    heading.appendChild(title);
    section.appendChild(heading);

    if (!projects.length) return section;

    const featured = createProjectCard(projects[0]);
    featured.classList.add("featured-project");

    section.appendChild(featured);

    if (projects.length > 1) {
        const details = document.createElement("details");
        details.className = "category-details";

        const summary = document.createElement("summary");
        summary.className = "view-all-btn";
        summary.textContent = `View all ${projects.length} designs`;

        details.appendChild(summary);

        const grid = document.createElement("div");
        grid.className = "gallery category-grid";

        projects.slice(1).forEach(project => {
            grid.appendChild(createProjectCard(project));
        });

        details.appendChild(grid);
        section.appendChild(details);

        details.addEventListener("toggle", () => {
            summary.textContent = details.open
                ? "Show less"
                : `View all ${projects.length} designs`;

            refreshAOS();
        });
    }

    return section;
}

/* ==========================================
   RENDER PORTFOLIO
========================================== */

function renderProjects() {
    if (!gallery) return;

    gallery.innerHTML = "";

    if (!allProjects.length) {
        gallery.innerHTML =
            "<p>No portfolio designs have been uploaded yet.</p>";
        return;
    }

    const groupedProjects = {};

    allProjects.forEach(project => {
        const category = normalizeCategory(project.category);

        if (!groupedProjects[category]) {
            groupedProjects[category] = [];
        }

        groupedProjects[category].push(project);
    });

    const categoryOrder = [
        "Branding",
        "Logo Design",
        "Print Design",
        "Social Media",
        "Advertising"
    ];

    const orderedCategories = [
        ...categoryOrder.filter(category => groupedProjects[category]),
        ...Object.keys(groupedProjects).filter(
            category => !categoryOrder.includes(category)
        )
    ];

    orderedCategories.forEach(category => {
        gallery.appendChild(
            createPortfolioCategory(category, groupedProjects[category])
        );
    });

    refreshAOS();
}

/* ==========================================
   PORTFOLIO CATEGORY NAVIGATION
========================================== */

function initializePortfolioNavigation() {
    const portfolioFilter = document.querySelector(".portfolio-filter");

    if (!portfolioFilter) return;

    portfolioFilter.querySelectorAll("button").forEach(button => {
        button.addEventListener("click", () => {
            const selected = button.dataset.category;

            if (selected === "All") {
                gallery?.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });

                return;
            }

            const targetCategory = normalizeCategory(selected);

            document.querySelectorAll(".portfolio-category").forEach(section => {
                const heading = section.querySelector(".category-title");

                if (
                    heading &&
                    heading.textContent.trim() === targetCategory
                ) {
                    section.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }
            });
        });
    });
}

/* ==========================================
   LOAD PORTFOLIO
========================================== */

async function loadProjects() {
    if (!gallery) return;

    gallery.innerHTML = "<p>Loading portfolio...</p>";

    try {
        const { data, error } = await supabase
            .from("projects")
            .select("id, title, description, category, image, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        allProjects = (data || []).filter(project => {
            return project.image &&
                String(project.image).trim() !== "";
        });

        renderProjects();

    } catch (error) {
        console.error("Portfolio loading error:", error);

        gallery.innerHTML =
            "<p>Unable to load portfolio. Please refresh the page.</p>";
    }
}

/* ==========================================
   SERVICE ICON CLASS HELPER
========================================== */

function getServiceIconClass(iconValue) {
    if (!iconValue) return "";

    const value = String(iconValue).trim();

    if (!value) return "";

    if (
        value.includes("fa-solid") ||
        value.includes("fa-regular") ||
        value.includes("fa-brands") ||
        value.includes("fas ") ||
        value.includes("far ") ||
        value.includes("fab ")
    ) {
        return value;
    }

    if (value.startsWith("fa-")) {
        return `fa-solid ${value}`;
    }

    return value;
}

/* ==========================================
   LOAD SERVICES
========================================== */

async function loadServices() {
    if (!servicesGrid) return;

    try {
        const { data, error } = await supabase
            .from("services")
            .select("id, title, description, icon, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        servicesGrid.innerHTML = "";

        if (!data || data.length === 0) {
            servicesGrid.innerHTML =
                "<p>No services available yet.</p>";
            return;
        }

        data.forEach(service => {
            const card = document.createElement("div");
            card.className = "service-card";

            if (service.icon) {
                const icon = document.createElement("i");

                icon.className = getServiceIconClass(service.icon);
                icon.setAttribute("aria-hidden", "true");

                card.appendChild(icon);
            }

            const title = document.createElement("h3");
            title.textContent = service.title || "Service";

            const description = document.createElement("p");
            description.textContent = service.description || "";

            card.appendChild(title);
            card.appendChild(description);

            servicesGrid.appendChild(card);
        });

        refreshAOS();

    } catch (error) {
        console.error("Services loading error:", error);

        servicesGrid.innerHTML =
            "<p>Unable to load services.</p>";
    }
}

/* ==========================================
   CLICKABLE SERVICES — SCROLL TO CONTACT
========================================== */

function activateServiceCards() {
    const serviceCards = document.querySelectorAll(".service-card");
    const contactSection = document.querySelector("#contact");

    if (!contactSection) return;

    serviceCards.forEach(card => {
        card.style.cursor = "pointer";

        card.addEventListener("click", () => {
            contactSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        });
    });
}

activateServiceCards();

/* ==========================================
   LOAD TESTIMONIALS
========================================== */

async function loadTestimonials() {
    if (!testimonialsGrid) return;

    try {
        const { data, error } = await supabase
            .from("testimonials")
            .select("id, name, company, message, rating, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        testimonialsGrid.innerHTML = "";

        if (!data || data.length === 0) {
            testimonialsGrid.innerHTML =
                "<p>No testimonials available yet.</p>";
            return;
        }

        data.forEach(testimonial => {
            const card = document.createElement("div");
            card.className = "testimonial-card";

            const rating = document.createElement("div");
            rating.className = "testimonial-rating";

            const stars = Math.max(
                0,
                Math.min(5, Number(testimonial.rating) || 0)
            );

            rating.textContent = "★".repeat(stars);

            const message = document.createElement("p");
            message.textContent = testimonial.message || "";

            const name = document.createElement("h3");
            name.textContent = testimonial.name || "Client";

            const company = document.createElement("span");
            company.textContent = testimonial.company || "";

            card.appendChild(rating);
            card.appendChild(message);
            card.appendChild(name);
            card.appendChild(company);

            testimonialsGrid.appendChild(card);
        });

        refreshAOS();

    } catch (error) {
        console.error("Testimonials loading error:", error);

        testimonialsGrid.innerHTML =
            "<p>Unable to load testimonials.</p>";
    }
}

/* ==========================================
   LOAD PROFILE
========================================== */

async function loadProfile() {
    try {
        const { data, error } = await supabase
            .from("profile")
            .select("*")
            .limit(1)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            console.warn("No profile information found.");
            return;
        }

        setText("profileName", data.full_name);
        setText("profileProfession", data.profession);
        setText("profileBio", data.bio);
        setText("profileLocation", data.location);
        setText("profileEmail", data.email);
        setText("profilePhone", data.phone);

        setImage("siteLogo", data.logo, "Mr Naths Concept Logo");
        setImage("profileImage", data.profile_image, data.full_name);
        setImage("aboutImage", data.about_image, data.full_name);

        setLink("facebookLink", data.facebook);
        setLink("instagramLink", data.instagram);
        setLink("linkedinLink", data.linkedin);
        setLink("behanceLink", data.behance);
        setLink("whatsappLink", data.whatsapp);
        setLink("tiktokLink", data.tiktok);

        const emailElement = getElement("profileEmail");

        if (emailElement && data.email) {
            emailElement.href = `mailto:${data.email}`;
        }

        const phoneElement = getElement("profilePhone");

        if (phoneElement && data.phone) {
            phoneElement.href = `tel:${data.phone}`;
        }

        initializeHeroSlideshow(data);

        setText("footerEmail", data.email);
        setText("profileEmailFooter", data.email);
        setText("footerPhone", data.phone);
        setText("profilePhoneFooter", data.phone);
        setText("footerLocation", data.location);
        setText("profileLocationFooter", data.location);

    } catch (error) {
        console.error("Profile loading error:", error);
    }
}

/* ==========================================
   CONTACT FORM
========================================== */

function initializeContactForm() {
    if (!contactForm) return;

    contactForm.addEventListener("submit", async event => {
        event.preventDefault();

        const name = getElement("name")?.value.trim() || "";
        const email = getElement("email")?.value.trim() || "";
        const phone = getElement("phone")?.value.trim() || "";
        const subject = getElement("subject")?.value.trim() || "";
        const message = getElement("message")?.value.trim() || "";

        if (!name || !email || !message) {
            if (contactStatus) {
                contactStatus.textContent =
                    "Please fill in your name, email and message.";
            }

            return;
        }

        const submitButton = contactForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        const originalButtonText = submitButton
            ? (submitButton.textContent || submitButton.value)
            : "";

        if (submitButton) {
            submitButton.disabled = true;

            if (submitButton.tagName === "INPUT") {
                submitButton.value = "Sending...";
            } else {
                submitButton.textContent = "Sending...";
            }
        }

        if (contactStatus) {
            contactStatus.textContent = "Sending your message...";
        }

        try {
            const { error } = await supabase
                .from("messages")
                .insert([{
                    name,
                    email,
                    phone,
                    subject,
                    message,
                    status: "unread"
                }]);

            if (error) throw error;

            if (contactStatus) {
                contactStatus.textContent =
                    "Your message has been sent successfully!";
            }

            contactForm.reset();

        } catch (error) {
            console.error("Contact form error:", error);

            if (contactStatus) {
                contactStatus.textContent =
                    "Message could not be sent. Please try again.";
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;

                if (submitButton.tagName === "INPUT") {
                    submitButton.value =
                        originalButtonText || "Send Message";
                } else {
                    submitButton.textContent =
                        originalButtonText || "Send Message";
                }
            }
        }
    });
}

/* ==========================================
   SCROLL TO TOP
========================================== */

function initializeScrollTop() {
    if (scrollTop) {
        scrollTop.addEventListener("click", () => {
            window.scrollTo({
                top: 0,
                behavior: "smooth"
            });
        });
    }

    const navbar = document.querySelector("header");

    window.addEventListener("scroll", () => {
        if (navbar) {
            navbar.classList.toggle("scrolled", window.scrollY > 50);
        }

        if (scrollTop) {
            scrollTop.style.display =
                window.scrollY > 300 ? "block" : "none";
        }
    });
}

/* ==========================================
   SAFE WEBSITE INITIALIZATION
========================================== */

async function runSafely(name, task) {
    try {
        await task();
    } catch (error) {
        console.error(`${name} failed:`, error);
    }
}

async function initializeWebsite() {
    console.log("Mr Naths Concept website starting...");

    initializeNavigation();
    initializeLightbox();
    initializePortfolioNavigation();
    initializeContactForm();
    initializeScrollTop();

    await Promise.all([
        runSafely("Portfolio", loadProjects),
        runSafely("Services", loadServices),
        runSafely("Testimonials", loadTestimonials),
        runSafely("Profile", loadProfile)
    ]);

    console.log("Mr Naths Concept website initialization complete.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeWebsite, {
        once: true
    });
} else {
    initializeWebsite();
}
/* ==========================================
   MR NATHS CONCEPT - PWA REGISTRATION
========================================== */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js")
      .catch(error => {
        console.error("PWA registration failed:", error);
      });
  });
}