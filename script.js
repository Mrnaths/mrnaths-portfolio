
import supabase from "./supabase.js";

/* ==========================================
   MR NATHS CONCEPT - MAIN WEBSITE SCRIPT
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
        console.error("Image could not be loaded:", url);
        image.style.display = "none";
    };
}

function setLink(id, url) {
    const element = getElement(id);

    if (!element) return;

    if (url && url.trim() !== "") {
        element.href = url;
        element.style.display = "";
    } else {
        element.removeAttribute("href");
        element.style.display = "none";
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
        "advertising": "Advertising",
        "advertisement": "Advertising"
    };

    return categories[value] || category.trim();
}

function refreshAOS() {
    if (window.AOS) {
        window.AOS.refresh();
    }
}


/* ==========================================
   MOBILE NAVIGATION
========================================== */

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


/* ==========================================
   CREATE PORTFOLIO IMAGE CARD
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

    card.appendChild(image);
    card.appendChild(details);

    return card;
}


/* ==========================================
   CREATE CATEGORY SECTION

   Shows one featured design initially.
   Other designs are revealed on demand.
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

    // Display only the first design initially.
    const featured = createProjectCard(projects[0]);
    featured.classList.add("featured-project");

    section.appendChild(featured);

    // Show the View All option only when there are more designs.
    if (projects.length > 1) {
        const details = document.createElement("details");
        details.className = "category-details";

        const summary = document.createElement("summary");
        summary.className = "view-all-btn";
        summary.textContent = `View all ${projects.length} designs`;

        details.appendChild(summary);

        const grid = document.createElement("div");
        grid.className = "gallery category-grid";

        // The first featured design is not duplicated.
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
   RENDER ALL PORTFOLIO CATEGORIES
========================================== */

function renderProjects() {
    if (!gallery) return;

    gallery.innerHTML = "";

    if (!allProjects.length) {
        gallery.innerHTML = "<p>No portfolio designs have been uploaded yet.</p>";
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
        const section = createPortfolioCategory(
            category,
            groupedProjects[category]
        );

        gallery.appendChild(section);
    });

    refreshAOS();
}


/* ==========================================
   LOAD PORTFOLIO FROM SUPABASE
========================================== */

async function loadProjects() {
    if (!gallery) return;

    gallery.innerHTML = "<p>Loading portfolio...</p>";

    try {
        const { data, error } = await supabase
            .from("projects")
            .select("id, title, description, category, image, created_at")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Portfolio loading error:", error);
            gallery.innerHTML =
                "<p>Unable to load portfolio. Please refresh the page.</p>";
            return;
        }

        console.log("Portfolio projects retrieved:", data);

        allProjects = (data || []).filter(project => {
            return project.image && project.image.trim() !== "";
        });

        renderProjects();

    } catch (error) {
        console.error("Unexpected portfolio error:", error);

        gallery.innerHTML =
            "<p>Something went wrong while loading the portfolio.</p>";
    }
}


/* ==========================================
   PORTFOLIO CATEGORY NAVIGATION

   Existing category buttons scroll to sections.
   They do not filter or hide other categories.
========================================== */

const portfolioFilter = document.querySelector(".portfolio-filter");

if (portfolioFilter) {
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

            const sections = document.querySelectorAll(".portfolio-category");

            sections.forEach(section => {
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
   LOAD SERVICES
========================================== */

async function loadServices() {
    if (!servicesGrid) return;

    try {
        const { data, error } = await supabase
            .from("services")
            .select("id, title, description, icon, created_at")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Services loading error:", error);
            servicesGrid.innerHTML = "<p>Unable to load services.</p>";
            return;
        }

        servicesGrid.innerHTML = "";

        if (!data || data.length === 0) {
            servicesGrid.innerHTML = "<p>No services available yet.</p>";
            return;
        }

        data.forEach(service => {
            const card = document.createElement("div");
            card.className = "service-card";

            if (service.icon) {
                const icon = document.createElement("i");
                icon.className = service.icon;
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
        console.error("Unexpected services error:", error);
        servicesGrid.innerHTML = "<p>Unable to load services.</p>";
    }
}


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

        if (error) {
            console.error("Testimonials loading error:", error);
            testimonialsGrid.innerHTML =
                "<p>Unable to load testimonials.</p>";
            return;
        }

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
        console.error("Unexpected testimonials error:", error);

        testimonialsGrid.innerHTML =
            "<p>Unable to load testimonials.</p>";
    }
}


/* ==========================================
   LOAD PROFILE INFORMATION
========================================== */

async function loadProfile() {
    try {
        const { data, error } = await supabase
            .from("profile")
            .select("*")
            .limit(1)
            .maybeSingle();

        if (error) {
            console.error("Profile loading error:", error);
            return;
        }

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

        // Update email and telephone links where applicable.
        const emailElement = getElement("profileEmail");

        if (emailElement && data.email) {
            emailElement.href = `mailto:${data.email}`;
        }

        const phoneElement = getElement("profilePhone");

        if (phoneElement && data.phone) {
            phoneElement.href = `tel:${data.phone}`;
        }

    } catch (error) {
        console.error("Unexpected profile error:", error);
    }
}


/* ==========================================
   CONTACT FORM
========================================== */

if (contactForm) {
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
            ? submitButton.textContent
            : "";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Sending...";
        }

        if (contactStatus) {
            contactStatus.textContent = "Sending your message...";
        }

        try {
            const { error } = await supabase
                .from("messages")
                .insert([
                    {
                        name,
                        email,
                        phone,
                        subject,
                        message,
                        status: "unread"
                    }
                ]);

            if (error) {
                console.error("Contact form error:", error);

                if (contactStatus) {
                    contactStatus.textContent =
                        "Message could not be sent. Please try again.";
                }

                return;
            }

            if (contactStatus) {
                contactStatus.textContent =
                    "Your message has been sent successfully!";
            }

            contactForm.reset();

        } catch (error) {
            console.error("Unexpected contact form error:", error);

            if (contactStatus) {
                contactStatus.textContent =
                    "Something went wrong. Please try again.";
            }

        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText || "Send Message";
            }
        }
    });
}


/* ==========================================
   SCROLL TO TOP
========================================== */

if (scrollTop) {
    scrollTop.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
    });
}


/* ==========================================
   STICKY NAVBAR
========================================== */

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


/* ==========================================
   ACTIVE NAVIGATION LINK
========================================== */

const navLinks = document.querySelectorAll(
    "#navMenu a[href^='#']"
);

navLinks.forEach(link => {
    link.addEventListener("click", () => {
        navLinks.forEach(item => item.classList.remove("active"));
        link.classList.add("active");
    });
});



/* ==========================================
   INITIALIZE WEBSITE
========================================== */

async function initializeWebsite() {
    console.log("Mr Naths Concept website initializing...");

    await Promise.allSettled([
        loadProjects(),
        loadServices(),
        loadTestimonials(),
        loadProfile()
    ]);

    console.log("Mr Naths Concept website initialized.");
}

initializeWebsite();

