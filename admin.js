
import supabase from "./supabase.js";

/* ==========================================
   MR NATHS CONCEPT
   PUBLIC WEBSITE SCRIPT
========================================== */

const $ = id => document.getElementById(id);

let allProjects = [];


/* ==========================================
   GENERAL HELPERS
========================================== */

function showText(id, value) {
    const element = $(id);
    if (element && value !== null && value !== undefined) {
        element.textContent = value;
    }
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined && text !== null) {
        element.textContent = text;
    }

    return element;
}

function setImage(id, url, alt) {
    const element = $(id);

    if (!element || !url) return;

    element.src = url;
    element.alt = alt || "";

    element.onerror = () => {
        console.error("Image failed to load:", url);
    };
}

function setSocialLink(id, url) {
    const element = $(id);

    if (!element) return;

    if (url && url.trim()) {
        element.href = url;
        element.target = "_blank";
        element.rel = "noopener noreferrer";
    } else {
        element.removeAttribute("href");
    }
}

function refreshAOS() {
    if (window.AOS) {
        window.AOS.refresh();
    }
}

function normalizeCategory(category) {
    if (!category) return "Other";

    const value = category.trim().toLowerCase();

    const categories = {
        "branding": "Branding",
        "brand identity": "Branding",
        "logo": "Logo Design",
        "logo design": "Logo Design",
        "print": "Print Design",
        "print design": "Print Design",
        "social media": "Social Media",
        "social media design": "Social Media",
        "advertising": "Advertising"
    };

    return categories[value] || category.trim();
}


/* ==========================================
   MOBILE NAVIGATION
========================================== */

const menuToggle = $("menuToggle");
const navMenu = $("navMenu");

if (menuToggle && navMenu) {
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
}


/* ==========================================
   LIGHTBOX
========================================== */

const lightbox = $("lightbox");
const lightboxImage = $("lightboxImage");
const closeLightbox = $("closeLightbox");

function openLightbox(url, title) {
    if (!lightbox || !lightboxImage || !url) return;

    lightboxImage.src = url;
    lightboxImage.alt = title || "Portfolio Preview";

    lightbox.style.display = "flex";
    document.body.style.overflow = "hidden";
}

function closePreview() {
    if (!lightbox) return;

    lightbox.style.display = "none";
    document.body.style.overflow = "";

    if (lightboxImage) {
        lightboxImage.src = "";
    }
}

if (closeLightbox) {
    closeLightbox.addEventListener("click", closePreview);
}

if (lightbox) {
    lightbox.addEventListener("click", event => {
        if (event.target === lightbox) {
            closePreview();
        }
    });
}

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closePreview();
});


/* ==========================================
   PORTFOLIO IMAGE CARD
========================================== */

function createProjectCard(project) {
    const card = createElement("div", "portfolio-card");

    const image = document.createElement("img");

    image.src = project.image;
    image.alt = project.title || "Portfolio Design";
    image.loading = "lazy";

    image.onerror = () => {
        console.error("Portfolio image error:", project.image);
        image.alt = "Image unavailable";
    };

    image.style.cursor = "pointer";

    image.addEventListener("click", () => {
        openLightbox(project.image, project.title);
    });

    const info = createElement("div", "portfolio-info");

    const title = createElement(
        "h3",
        "",
        project.title || "Untitled Design"
    );

    info.appendChild(title);

    if (project.description) {
        info.appendChild(
            createElement("p", "", project.description)
        );
    }

    card.appendChild(image);
    card.appendChild(info);

    return card;
}


/* ==========================================
   PORTFOLIO CATEGORY

   One featured design initially.
   Remaining designs expand on request.
========================================== */

function createPortfolioCategory(categoryName, projects) {
    const section = createElement(
        "section",
        "portfolio-category"
    );

    const heading = createElement(
        "div",
        "category-header"
    );

    const title = createElement(
        "h3",
        "category-title",
        categoryName
    );

    heading.appendChild(title);
    section.appendChild(heading);

    if (!projects.length) return section;

    // First design is displayed initially.
    const featured = createProjectCard(projects[0]);

    featured.classList.add("featured-project");

    section.appendChild(featured);

    // Only show expansion when more designs exist.
    if (projects.length > 1) {
        const details = document.createElement("details");

        details.className = "category-details";

        const summary = createElement(
            "summary",
            "view-all-btn",
            `View all ${projects.length} designs`
        );

        details.appendChild(summary);

        const grid = createElement(
            "div",
            "category-grid"
        );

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
    const gallery = $("gallery");

    if (!gallery) return;

    gallery.innerHTML = "";

    if (!allProjects.length) {
        gallery.appendChild(
            createElement(
                "p",
                "",
                "No portfolio designs available yet."
            )
        );

        return;
    }

    const groups = {};

    allProjects.forEach(project => {
        const category = normalizeCategory(project.category);

        if (!groups[category]) {
            groups[category] = [];
        }

        groups[category].push(project);
    });

    const categoryOrder = [
        "Branding",
        "Logo Design",
        "Print Design",
        "Social Media",
        "Advertising"
    ];

    const orderedCategories = [
        ...categoryOrder.filter(name => groups[name]),
        ...Object.keys(groups).filter(
            name => !categoryOrder.includes(name)
        )
    ];

    orderedCategories.forEach(category => {
        const section = createPortfolioCategory(
            category,
            groups[category]
        );

        gallery.appendChild(section);
    });

    refreshAOS();
}


/* ==========================================
   LOAD PORTFOLIO
========================================== */

async function loadProjects() {
    const gallery = $("gallery");

    if (!gallery) return;

    gallery.textContent = "Loading portfolio...";

    try {
        const { data, error } = await supabase
            .from("projects")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        console.log("Projects loaded:", data);

        allProjects = (data || []).filter(project =>
            project.image &&
            project.image.trim() !== ""
        );

        renderProjects();

    } catch (error) {
        console.error("Portfolio error:", error);

        gallery.textContent =
            "Unable to load portfolio. Please try again later.";
    }
}


/* ==========================================
   PORTFOLIO CATEGORY BUTTONS
========================================== */

const filterButtons = document.querySelectorAll(
    ".portfolio-filter button"
);

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        const selected = button.dataset.category;

        filterButtons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        if (selected === "All") {
            $("portfolio")?.scrollIntoView({
                behavior: "smooth"
            });

            return;
        }

        const target = normalizeCategory(selected);

        const sections = document.querySelectorAll(
            ".portfolio-category"
        );

        sections.forEach(section => {
            const heading = section.querySelector(
                ".category-title"
            );

            if (heading?.textContent === target) {
                section.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }
        });
    });
});


/* ==========================================
   LOAD SERVICES
========================================== */

async function loadServices() {
    const container = $("servicesGrid");

    if (!container) return;

    container.textContent = "Loading services...";

    try {
        const { data, error } = await supabase
            .from("services")
            .select("*")
            .order("created_at", { ascending: true });

        if (error) throw error;

        container.innerHTML = "";

        if (!data || data.length === 0) {
            container.textContent = "No services available yet.";
            return;
        }

        data.forEach(service => {
            const card = createElement("div", "service-card");

            if (service.icon) {
                const icon = createElement("i", service.icon);
                card.appendChild(icon);
            }

            card.appendChild(
                createElement("h3", "", service.title)
            );

            card.appendChild(
                createElement("p", "", service.description || "")
            );

            container.appendChild(card);
        });

        refreshAOS();

    } catch (error) {
        console.error("Services error:", error);
        container.textContent = "Unable to load services.";
    }
}


/* ==========================================
   LOAD TESTIMONIALS
========================================== */

async function loadTestimonials() {
    const container = $("testimonialsGrid");

    if (!container) return;

    container.textContent = "Loading testimonials...";

    try {
        const { data, error } = await supabase
            .from("testimonials")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        container.innerHTML = "";

        if (!data || data.length === 0) {
            container.textContent = "No testimonials available yet.";
            return;
        }

        data.forEach(item => {
            const card = createElement(
                "div",
                "testimonial-card"
            );

            const rating = Math.max(
                0,
                Math.min(5, Number(item.rating) || 0)
            );

            card.appendChild(
                createElement(
                    "div",
                    "testimonial-rating",
                    "★".repeat(rating)
                )
            );

            card.appendChild(
                createElement("p", "", item.message || "")
            );

            card.appendChild(
                createElement("h3", "", item.name || "Client")
            );

            if (item.company) {
                card.appendChild(
                    createElement("span", "", item.company)
                );
            }

            container.appendChild(card);
        });

        refreshAOS();

    } catch (error) {
        console.error("Testimonials error:", error);

        container.textContent =
            "Unable to load testimonials.";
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
            console.warn("No profile record found.");
            return;
        }

        showText("profileName", data.full_name);
        showText("profileProfession", data.profession);
        showText("profileBio", data.bio);

        showText("profileEmail", data.email);
        showText("profilePhone", data.phone);
        showText("profileLocation", data.location);

        showText("profileEmailFooter", data.email);
        showText("profilePhoneFooter", data.phone);
        showText("profileLocationFooter", data.location);

        setImage("siteLogo", data.logo, "Mr Naths Concept Logo");

        setImage(
            "profileImage",
            data.profile_image,
            data.full_name
        );

        setImage(
            "aboutImage",
            data.about_image,
            "About Mr Naths Concept"
        );

        setSocialLink("facebookLink", data.facebook);
        setSocialLink("instagramLink", data.instagram);
        setSocialLink("linkedinLink", data.linkedin);
        setSocialLink("behanceLink", data.behance);
        setSocialLink("whatsappLink", data.whatsapp);
        setSocialLink("tiktokLink", data.tiktok);

        if (data.email) {
            const email = $("profileEmail");
            const footerEmail = $("footerEmail");

            if (email) email.href = `mailto:${data.email}`;
            if (footerEmail) footerEmail.href = `mailto:${data.email}`;
        }

        if (data.phone) {
            const phone = $("profilePhone");
            const footerPhone = $("footerPhone");

            if (phone) phone.href = `tel:${data.phone}`;
            if (footerPhone) footerPhone.href = `tel:${data.phone}`;
        }

    } catch (error) {
        console.error("Profile error:", error);
    }
}


/* ==========================================
   CONTACT FORM
========================================== */

const contactForm = $("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", async event => {
        event.preventDefault();

        const name = $("name")?.value.trim() || "";
        const email = $("email")?.value.trim() || "";
        const phone = $("phone")?.value.trim() || "";
        const subject = $("subject")?.value.trim() || "";
        const message = $("message")?.value.trim() || "";

        const status = $("contactStatus");

        if (!name || !email || !message) {
            if (status) {
                status.textContent =
                    "Please complete the required fields.";
            }

            return;
        }

        const button = contactForm.querySelector(
            'button[type="submit"]'
        );

        if (button) {
            button.disabled = true;
            button.textContent = "Sending...";
        }

        if (status) status.textContent = "Sending message...";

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

            if (status) {
                status.textContent =
                    "Your message has been sent successfully!";
            }

            contactForm.reset();

        } catch (error) {
            console.error("Contact form error:", error);

            if (status) {
                status.textContent =
                    "Unable to send your message. Please try again.";
            }

        } finally {
            if (button) {
                button.disabled = false;
                button.textContent = "Send Message";
            }
        }
    });
}


/* ==========================================
   STICKY NAVIGATION
========================================== */

const header = document.querySelector(".header");

window.addEventListener("scroll", () => {
    if (header) {
        header.classList.toggle(
            "scrolled",
            window.scrollY > 50
        );
    }

    const scrollTop = $("scrollTop");

    if (scrollTop) {
        scrollTop.style.display =
            window.scrollY > 300 ? "block" : "none";
    }
});


/* ==========================================
   SCROLL TO TOP
========================================== */

const scrollTop = $("scrollTop");

if (scrollTop) {
    scrollTop.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}


/* ==========================================
   ACTIVE NAVIGATION
========================================== */

document.querySelectorAll("#navMenu a").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll("#navMenu a").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
    });
});


/* ==========================================
   AOS INITIALIZATION
========================================== */

if (window.AOS) {
    window.AOS.init({
        duration: 800,
        once: true,
        offset: 100
    });
}


/* ==========================================
   INITIALIZE WEBSITE
========================================== */

async function initializeWebsite() {
    console.log("Mr Naths Concept website starting...");

    await Promise.allSettled([
        loadProjects(),
        loadServices(),
        loadTestimonials(),
        loadProfile()
    ]);

    refreshAOS();

    console.log("Mr Naths Concept website ready.");
}

initializeWebsite();
