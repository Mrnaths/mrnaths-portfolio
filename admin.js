
import supabase from "./supabase.js";

/* ==========================================
   MR NATHS CONCEPT - COMPLETE ADMIN SCRIPT
========================================== */

/* ==========================================
   HELPER FUNCTIONS
========================================== */

function getElement(id) {
    return document.getElementById(id);
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showError(message) {
    alert(message || "Something went wrong. Please try again.");
}

function setStatus(element, message, color = "#5B1020") {
    if (!element) return;
    element.textContent = message;
    element.style.color = color;
}

function getFile(input) {
    return input?.files?.[0] || null;
}

/* ==========================================
   AUTHENTICATION
========================================== */

const {
    data: { session },
    error: sessionError
} = await supabase.auth.getSession();

if (sessionError || !session) {
    window.location.replace("login.html");
    throw new Error("Admin authentication required.");
}

/* ==========================================
   SIDEBAR NAVIGATION
========================================== */

const navLinks = document.querySelectorAll("[data-page]");
const sections = document.querySelectorAll(".section");

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        navLinks.forEach(item =>
            item.classList.remove("active")
        );

        sections.forEach(section =>
            section.classList.remove("active")
        );

        link.classList.add("active");

        const page = getElement(link.dataset.page);

        if (page) {
            page.classList.add("active");
        }
    });
});

/* ==========================================
   LOGOUT
========================================== */

const logoutBtn = getElement("logoutBtn");

if (logoutBtn) {
    logoutBtn.addEventListener("click", async event => {
        event.preventDefault();

        const { error } = await supabase.auth.signOut();

        if (error) {
            showError(error.message);
            return;
        }

        window.location.replace("login.html");
    });
}

/* ==========================================
   IMAGE STORAGE FUNCTIONS
========================================== */

async function uploadImage(file, prefix = "image") {
    if (!file) return null;

    if (!file.type.startsWith("image/")) {
        throw new Error("Please select a valid image file.");
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");

    const filename =
        `${prefix}-${Date.now()}-${safeName}`;

    const { error } = await supabase.storage
        .from("portfolio")
        .upload(filename, file, {
            cacheControl: "3600",
            upsert: false
        });

    if (error) throw error;

    const { data } = supabase.storage
        .from("portfolio")
        .getPublicUrl(filename);

    if (!data?.publicUrl) {
        throw new Error("Could not obtain the uploaded image URL.");
    }

    return data.publicUrl;
}

async function deleteStorageImage(imageUrl) {
    if (!imageUrl) return;

    try {
        const url = new URL(imageUrl);

        const marker = "/storage/v1/object/public/portfolio/";

        const position = url.pathname.indexOf(marker);

        if (position === -1) return;

        const filePath = decodeURIComponent(
            url.pathname.substring(position + marker.length)
        );

        const { error } = await supabase.storage
            .from("portfolio")
            .remove([filePath]);

        if (error) {
            console.error("Storage deletion error:", error);
        }
    } catch (error) {
        console.error("Could not delete image:", error);
    }
}

/* ==========================================
   DASHBOARD ELEMENTS
========================================== */

const projectCount = getElement("projectCount");
const messageCount = getElement("messageCount");
const categoryCount = getElement("categoryCount");
const todayCount = getElement("todayCount");

/* ==========================================
   DASHBOARD STATISTICS
========================================== */

async function loadStats() {
    try {
        const { data: projects, error: projectError } =
            await supabase
                .from("projects")
                .select("id, category, created_at");

        const { data: messages, error: messageError } =
            await supabase
                .from("messages")
                .select("id");

        if (projectError) throw projectError;
        if (messageError) throw messageError;

        if (projectCount) {
            projectCount.textContent = projects?.length || 0;
        }

        if (messageCount) {
            messageCount.textContent = messages?.length || 0;
        }

        const categories = new Set(
            (projects || [])
                .map(project => project.category)
                .filter(Boolean)
        );

        if (categoryCount) {
            categoryCount.textContent = categories.size;
        }

        const today = new Date().toDateString();

        const uploadsToday = (projects || []).filter(project =>
            new Date(project.created_at).toDateString() === today
        );

        if (todayCount) {
            todayCount.textContent = uploadsToday.length;
        }

    } catch (error) {
        console.error("Dashboard statistics error:", error);
    }
}

/* ==========================================
   PORTFOLIO ELEMENTS
========================================== */

const title = getElement("title");
const description = getElement("description");
const category = getElement("category");
const image = getElement("image");

const previewImage = getElement("previewImage");
const previewText = getElement("previewText");

const uploadBtn = getElement("uploadBtn");
const status = getElement("status");
const gallery = getElement("gallery");

let editingId = null;
let currentImage = "";


/* ==========================================
   PROJECT IMAGE PREVIEW
========================================== */

const projectImageInput = document.getElementById("image");
const projectPreviewImage = document.getElementById("previewImage");
const projectPreviewText = document.getElementById("previewText");

if (projectImageInput && projectPreviewImage) {

    projectPreviewImage.style.display = "none";
    projectPreviewImage.removeAttribute("src");

    projectImageInput.addEventListener("change", function () {

        const file = this.files && this.files[0];

        if (!file) {
            projectPreviewImage.removeAttribute("src");
            projectPreviewImage.style.display = "none";

            if (projectPreviewText) {
                projectPreviewText.textContent =
                    "Image preview will appear here.";
            }

            return;
        }

        if (!file.type.startsWith("image/")) {
            alert("Please select a valid image file.");
            this.value = "";
            return;
        }

        const imageURL = URL.createObjectURL(file);

        projectPreviewImage.onload = function () {
            projectPreviewImage.style.display = "block";

            if (projectPreviewText) {
                projectPreviewText.textContent = "";
            }

            URL.revokeObjectURL(imageURL);
        };

        projectPreviewImage.onerror = function () {
            projectPreviewImage.style.display = "none";

            if (projectPreviewText) {
                projectPreviewText.textContent =
                    "Unable to preview this image. Please select another.";
            }

            URL.revokeObjectURL(imageURL);
        };

        projectPreviewImage.src = imageURL;
    });
}


/* ==========================================
   LOAD PORTFOLIO PROJECTS
========================================== */

async function loadProjects() {
    if (!gallery) return;

    gallery.innerHTML = "<p>Loading projects...</p>";

    const { data: projects, error } = await supabase
        .from("projects")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        gallery.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
        return;
    }

    if (!projects?.length) {
        gallery.innerHTML = "<p>No projects uploaded.</p>";
        return;
    }

    gallery.innerHTML = "";

    projects.forEach(project => {
        const card = document.createElement("div");

        card.className = "project";

        card.innerHTML = `
            <img
                src="${escapeHTML(project.image)}"
                alt="${escapeHTML(project.title)}">

            <div class="project-content">

                <h3>${escapeHTML(project.title)}</h3>

                <p>${escapeHTML(project.description || "")}</p>

                <small>${escapeHTML(project.category || "")}</small>

                <div style="display:flex;gap:10px;margin-top:15px;">

                    <button class="editProject"
                        data-id="${escapeHTML(project.id)}">
                        Edit
                    </button>

                    <button class="deleteProject"
                        data-id="${escapeHTML(project.id)}">
                        Delete
                    </button>

                </div>
            </div>
        `;

        gallery.appendChild(card);
    });

    gallery.querySelectorAll(".editProject").forEach(button => {
        button.addEventListener("click", () => {
            editProject(button.dataset.id);
        });
    });

    gallery.querySelectorAll(".deleteProject").forEach(button => {
        button.addEventListener("click", () => {
            deleteProject(button.dataset.id);
        });
    });
}

/* ==========================================
   SAVE PROJECT
========================================== */

if (uploadBtn) {
    uploadBtn.addEventListener("click", saveProject);
}

async function saveProject() {
    if (!title || !category || !image || !status) return;

    if (!title.value.trim() || !category.value) {
        setStatus(status, "Enter a project title and select a category.", "red");
        return;
    }

    if (!editingId && !getFile(image)) {
        setStatus(status, "Please select a project image.", "red");
        return;
    }

    uploadBtn.disabled = true;
    setStatus(status, "Processing...", "#5B1020");

    try {
        let imageUrl = currentImage;

        if (getFile(image)) {
            imageUrl = await uploadImage(
                getFile(image),
                "project"
            );
        }

        const project = {
            title: title.value.trim(),
            description: description?.value.trim() || "",
            category: category.value,
            image: imageUrl
        };

        let result;

        if (editingId) {
            result = await supabase
                .from("projects")
                .update(project)
                .eq("id", editingId);
        } else {
            result = await supabase
                .from("projects")
                .insert([project]);
        }

        if (result.error) throw result.error;

        setStatus(
            status,
            editingId
                ? "Project updated successfully."
                : "Project uploaded successfully.",
            "green"
        );

        editingId = null;
        currentImage = "";

        title.value = "";
        description.value = "";
        category.selectedIndex = 0;
        image.value = "";

        if (previewImage) previewImage.style.display = "none";
        if (previewText) previewText.style.display = "block";

        uploadBtn.textContent = "Upload Project";

        await loadProjects();
        await loadStats();

    } catch (error) {
        setStatus(status, error.message, "red");
    } finally {
        uploadBtn.disabled = false;
    }
}

/* ==========================================
   EDIT PROJECT
========================================== */

async function editProject(id) {
    const { data, error } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .single();

    if (error) {
        showError(error.message);
        return;
    }

    editingId = data.id;
    currentImage = data.image;

    title.value = data.title || "";
    description.value = data.description || "";
    category.value = data.category || "";

    if (previewImage) {
        previewImage.src = data.image;
        previewImage.style.display = "block";
    }

    if (previewText) {
        previewText.style.display = "none";
    }

    uploadBtn.textContent = "Update Project";

    document.querySelector('[data-page="projects"]')?.click();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

/* ==========================================
   DELETE PROJECT
========================================== */

async function deleteProject(id) {
    if (!confirm("Delete this project?")) return;

    const { data, error } = await supabase
        .from("projects")
        .select("image")
        .eq("id", id)
        .single();

    if (error) {
        showError(error.message);
        return;
    }

    const { error: deleteError } = await supabase
        .from("projects")
        .delete()
        .eq("id", id);

    if (deleteError) {
        showError(deleteError.message);
        return;
    }

    await deleteStorageImage(data.image);

    await loadProjects();
    await loadStats();
}

/* ==========================================
   PROFILE ELEMENTS
========================================== */

const fullName = getElement("fullName");
const profession = getElement("profession");
const bio = getElement("bio");

const aboutEmail = getElement("aboutEmail");
const aboutPhone = getElement("aboutPhone");
const aboutLocation = getElement("aboutLocation");

const facebook = getElement("facebook");
const instagram = getElement("instagram");
const linkedin = getElement("linkedin");
const behance = getElement("behance");
const whatsapp = getElement("whatsapp");
const tiktok = getElement("tiktok");

const logoImage = getElement("logoImage");
const heroImage = getElement("heroImage");
const aboutImageUpload = getElement("aboutImageUpload");

const saveProfile = getElement("saveProfile");

const heroBgImage1 = getElement("heroBgImage1");
const heroBgImage2 = getElement("heroBgImage2");
const heroBgImage3 = getElement("heroBgImage3");
const heroBgImage4 = getElement("heroBgImage4");

const heroBgDuration = getElement("heroBgDuration");

const backgroundUploads = [
    { input: heroBgImage1, column: "hero_bg_1" },
    { input: heroBgImage2, column: "hero_bg_2" },
    { input: heroBgImage3, column: "hero_bg_3" },
    { input: heroBgImage4, column: "hero_bg_4" }
];

let profileRecord = null;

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

        profileRecord = data;

        if (!data) return;

        if (fullName) fullName.value = data.full_name || "";
        if (profession) profession.value = data.profession || "";
        if (bio) bio.value = data.bio || "";

        if (aboutEmail) aboutEmail.value = data.email || "";
        if (aboutPhone) aboutPhone.value = data.phone || "";
        if (aboutLocation) aboutLocation.value = data.location || "";

        if (facebook) facebook.value = data.facebook || "";
        if (instagram) instagram.value = data.instagram || "";
        if (linkedin) linkedin.value = data.linkedin || "";
        if (behance) behance.value = data.behance || "";
        if (whatsapp) whatsapp.value = data.whatsapp || "";
        if (tiktok) tiktok.value = data.tiktok || "";

        if (heroBgDuration) {
            heroBgDuration.value = data.hero_bg_duration || 5;
        }

    } catch (error) {
        console.error("Profile loading error:", error);
    }
}

/* ==========================================
   SAVE PROFILE AND UPLOAD IMAGES
========================================== */

if (saveProfile) {
    saveProfile.addEventListener("click", saveProfileData);
}

async function saveProfileData() {
    saveProfile.disabled = true;
    saveProfile.textContent = "Saving...";

    try {
        const profileData = {
            full_name: fullName?.value.trim() || "",
            profession: profession?.value.trim() || "",
            bio: bio?.value.trim() || "",

            email: aboutEmail?.value.trim() || "",
            phone: aboutPhone?.value.trim() || "",
            location: aboutLocation?.value.trim() || "",

            facebook: facebook?.value.trim() || "",
            instagram: instagram?.value.trim() || "",
            linkedin: linkedin?.value.trim() || "",
            behance: behance?.value.trim() || "",
            whatsapp: whatsapp?.value.trim() || "",
            tiktok: tiktok?.value.trim() || "",

            hero_bg_duration: Number(heroBgDuration?.value) || 5
        };

        if (getFile(logoImage)) {
            profileData.logo = await uploadImage(
                getFile(logoImage),
                "logo"
            );
        }

        if (getFile(heroImage)) {
            profileData.profile_image = await uploadImage(
                getFile(heroImage),
                "hero-profile"
            );
        }

        if (getFile(aboutImageUpload)) {
            profileData.about_image = await uploadImage(
                getFile(aboutImageUpload),
                "about"
            );
        }

        for (const item of backgroundUploads) {
            const file = getFile(item.input);

            if (file) {
                profileData[item.column] = await uploadImage(
                    file,
                    item.column
                );
            }
        }

        let result;

        if (profileRecord?.id) {
            result = await supabase
                .from("profile")
                .update(profileData)
                .eq("id", profileRecord.id);
        } else if (profileRecord) {
            throw new Error(
                "Your profile row has no id column. Please check your profile table structure before saving."
            );
        } else {
            result = await supabase
                .from("profile")
                .insert([profileData]);
        }

        if (result.error) throw result.error;

        await loadProfile();

        [
            logoImage,
            heroImage,
            aboutImageUpload,
            heroBgImage1,
            heroBgImage2,
            heroBgImage3,
            heroBgImage4
        ].forEach(input => {
            if (input) input.value = "";
        });

        alert("Profile and website images saved successfully.");

    } catch (error) {
        console.error("Profile saving error:", error);
        showError("Profile could not be saved: " + error.message);
    } finally {
        saveProfile.disabled = false;
        saveProfile.innerHTML =
            '<i class="fas fa-save"></i> Save Profile';
    }
}

/* ==========================================
   SERVICE ELEMENTS
========================================== */

const serviceTitle = getElement("serviceTitle");
const serviceDescription = getElement("serviceDescription");
const serviceIcon = getElement("serviceIcon");

const saveService = getElement("saveService");
const servicesList = getElement("servicesList");

let editingServiceId = null;

/* ==========================================
   LOAD SERVICES
========================================== */

async function loadServices() {
    if (!servicesList) return;

    servicesList.innerHTML = "<p>Loading services...</p>";

    const { data, error } = await supabase
        .from("services")
        .select("*")
        .order("created_at", { ascending: true });

    if (error) {
        servicesList.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
        return;
    }

    servicesList.innerHTML = "";

    if (!data?.length) {
        servicesList.innerHTML = "<p>No services added yet.</p>";
        return;
    }

    data.forEach(service => {
        const card = document.createElement("div");

        card.className = "project";

        card.innerHTML = `
            <div class="project-content">
                <h3>${escapeHTML(service.title)}</h3>
                <p>${escapeHTML(service.description || "")}</p>
                <small>${escapeHTML(service.icon || "")}</small>

                <div>
                    <button class="editService"
                        data-id="${escapeHTML(service.id)}">
                        Edit
                    </button>

                    <button class="deleteService"
                        data-id="${escapeHTML(service.id)}">
                        Delete
                    </button>
                </div>
            </div>
        `;

        servicesList.appendChild(card);
    });

    servicesList.querySelectorAll(".editService").forEach(button => {
        button.addEventListener("click", () => {
            editService(button.dataset.id);
        });
    });

    servicesList.querySelectorAll(".deleteService").forEach(button => {
        button.addEventListener("click", () => {
            deleteService(button.dataset.id);
        });
    });
}

/* ==========================================
   SAVE SERVICE
========================================== */

if (saveService) {
    saveService.addEventListener("click", async () => {
        const service = {
            title: serviceTitle.value.trim(),
            description: serviceDescription.value.trim(),
            icon: serviceIcon.value.trim()
        };

        if (!service.title) {
            alert("Please enter a service title.");
            return;
        }

        saveService.disabled = true;

        try {
            let result;

            if (editingServiceId) {
                result = await supabase
                    .from("services")
                    .update(service)
                    .eq("id", editingServiceId);
            } else {
                result = await supabase
                    .from("services")
                    .insert([service]);
            }

            if (result.error) throw result.error;

            editingServiceId = null;

            serviceTitle.value = "";
            serviceDescription.value = "";
            serviceIcon.value = "";

            saveService.textContent = "Save Service";

            await loadServices();

        } catch (error) {
            showError(error.message);
        } finally {
            saveService.disabled = false;
        }
    });
}

/* ==========================================
   EDIT SERVICE
========================================== */

async function editService(id) {
    const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("id", id)
        .single();

    if (error) {
        showError(error.message);
        return;
    }

    editingServiceId = id;

    serviceTitle.value = data.title || "";
    serviceDescription.value = data.description || "";
    serviceIcon.value = data.icon || "";

    saveService.textContent = "Update Service";

    document.querySelector('[data-page="services"]')?.click();
}

/* ==========================================
   DELETE SERVICE
========================================== */

async function deleteService(id) {
    if (!confirm("Delete this service?")) return;

    const { error } = await supabase
        .from("services")
        .delete()
        .eq("id", id);

    if (error) {
        showError(error.message);
        return;
    }

    await loadServices();
}

/* ==========================================
   TESTIMONIAL ELEMENTS
========================================== */

const clientName = getElement("clientName");
const clientCompany = getElement("clientCompany");
const clientMessage = getElement("clientMessage");
const clientRating = getElement("clientRating");

const saveTestimonial = getElement("saveTestimonial");
const testimonialsList = getElement("testimonialsList");

let editingTestimonialId = null;

/* ==========================================
   LOAD TESTIMONIALS
========================================== */

async function loadTestimonials() {
    if (!testimonialsList) return;

    testimonialsList.innerHTML = "<p>Loading testimonials...</p>";

    const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        testimonialsList.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
        return;
    }

    testimonialsList.innerHTML = "";

    if (!data?.length) {
        testimonialsList.innerHTML =
            "<p>No testimonials added yet.</p>";
        return;
    }

    data.forEach(item => {
        const card = document.createElement("div");

        card.className = "project";

        const rating = Math.max(
            0,
            Math.min(5, Number(item.rating) || 0)
        );

        card.innerHTML = `
            <div class="project-content">
                <h3>${escapeHTML(item.name)}</h3>

                <small>${escapeHTML(item.company || "")}</small>

                <p>${escapeHTML(item.message)}</p>

                <p>${"★".repeat(rating)}${"☆".repeat(5 - rating)}</p>

                <button class="editTestimonial"
                    data-id="${escapeHTML(item.id)}">
                    Edit
                </button>

                <button class="deleteTestimonial"
                    data-id="${escapeHTML(item.id)}">
                    Delete
                </button>
            </div>
        `;

        testimonialsList.appendChild(card);
    });

    testimonialsList.querySelectorAll(".editTestimonial").forEach(button => {
        button.addEventListener("click", () => {
            editTestimonial(button.dataset.id);
        });
    });

    testimonialsList.querySelectorAll(".deleteTestimonial").forEach(button => {
        button.addEventListener("click", () => {
            deleteTestimonial(button.dataset.id);
        });
    });
}

/* ==========================================
   SAVE TESTIMONIAL
========================================== */

if (saveTestimonial) {
    saveTestimonial.addEventListener("click", async () => {
        const testimonial = {
            name: clientName.value.trim(),
            company: clientCompany.value.trim(),
            message: clientMessage.value.trim(),
            rating: Number(clientRating.value)
        };

        if (!testimonial.name || !testimonial.message) {
            alert("Please enter the client name and testimonial.");
            return;
        }

        saveTestimonial.disabled = true;

        try {
            let result;

            if (editingTestimonialId) {
                result = await supabase
                    .from("testimonials")
                    .update(testimonial)
                    .eq("id", editingTestimonialId);
            } else {
                result = await supabase
                    .from("testimonials")
                    .insert([testimonial]);
            }

            if (result.error) throw result.error;

            editingTestimonialId = null;

            clientName.value = "";
            clientCompany.value = "";
            clientMessage.value = "";
            clientRating.value = "5";

            saveTestimonial.textContent = "Save Testimonial";

            await loadTestimonials();

        } catch (error) {
            showError(error.message);
        } finally {
            saveTestimonial.disabled = false;
        }
    });
}

/* ==========================================
   EDIT TESTIMONIAL
========================================== */

async function editTestimonial(id) {
    const { data, error } = await supabase
        .from("testimonials")
        .select("*")
        .eq("id", id)
        .single();

    if (error) {
        showError(error.message);
        return;
    }

    editingTestimonialId = id;

    clientName.value = data.name || "";
    clientCompany.value = data.company || "";
    clientMessage.value = data.message || "";
    clientRating.value = String(data.rating || 5);

    saveTestimonial.textContent = "Update Testimonial";

    document.querySelector('[data-page="testimonials"]')?.click();
}

/* ==========================================
   DELETE TESTIMONIAL
========================================== */

async function deleteTestimonial(id) {
    if (!confirm("Delete this testimonial?")) return;

    const { error } = await supabase
        .from("testimonials")
        .delete()
        .eq("id", id);

    if (error) {
        showError(error.message);
        return;
    }

    await loadTestimonials();
}

/* ==========================================
   MESSAGE ELEMENTS
========================================== */

const messagesContainer =
    document.querySelector('#messages .card > #messages') ||
    document.querySelector('#messages .card div[id="messages"]');

const filterButtons = document.querySelectorAll(".filter-btn");

let currentMessageFilter = "All";

/* ==========================================
   LOAD MESSAGES
========================================== */

async function loadMessages(filter = currentMessageFilter) {
    if (!messagesContainer) return;

    messagesContainer.innerHTML = "<p>Loading messages...</p>";

    const { data, error } = await supabase
        .from("messages")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        messagesContainer.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
        return;
    }

    let messages = data || [];

    if (filter !== "All") {
        messages = messages.filter(message =>
            String(message.status || "Unread").toLowerCase() ===
            filter.toLowerCase()
        );
    }

    messagesContainer.innerHTML = "";

    if (!messages.length) {
        messagesContainer.innerHTML = "<p>No messages found.</p>";
        return;
    }

    messages.forEach(message => {
        const card = document.createElement("div");

        card.className = "project";
        card.style.marginBottom = "18px";

        const messageStatus = message.status || "Unread";

        card.innerHTML = `
            <div class="project-content">

                <h3>${escapeHTML(message.name)}</h3>

                <p><strong>Email:</strong>
                    ${escapeHTML(message.email || "")}
                </p>

                <p><strong>Phone:</strong>
                    ${escapeHTML(message.phone || "")}
                </p>

                <p><strong>Subject:</strong>
                    ${escapeHTML(message.subject || "")}
                </p>

                <p>${escapeHTML(message.message || "")}</p>

                <small>Status: ${escapeHTML(messageStatus)}</small>

                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:15px;">

                    <button class="messageRead"
                        data-id="${escapeHTML(message.id)}">
                        Mark Read
                    </button>

                    <button class="messageReplied"
                        data-id="${escapeHTML(message.id)}">
                        Mark Replied
                    </button>

                    <button class="messageDelete"
                        data-id="${escapeHTML(message.id)}">
                        Delete
                    </button>

                </div>

            </div>
        `;

        messagesContainer.appendChild(card);
    });

    messagesContainer.querySelectorAll(".messageRead").forEach(button => {
        button.addEventListener("click", () => {
            updateMessageStatus(button.dataset.id, "Read");
        });
    });

    messagesContainer.querySelectorAll(".messageReplied").forEach(button => {
        button.addEventListener("click", () => {
            updateMessageStatus(button.dataset.id, "Replied");
        });
    });

    messagesContainer.querySelectorAll(".messageDelete").forEach(button => {
        button.addEventListener("click", () => {
            deleteMessage(button.dataset.id);
        });
    });
}

/* ==========================================
   MESSAGE FILTERS
========================================== */

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(item =>
            item.classList.remove("active")
        );

        button.classList.add("active");

        currentMessageFilter = button.dataset.status || "All";

        loadMessages(currentMessageFilter);
    });
});

/* ==========================================
   UPDATE MESSAGE STATUS
========================================== */

async function updateMessageStatus(id, newStatus) {
    const { error } = await supabase
        .from("messages")
        .update({ status: newStatus })
        .eq("id", id);

    if (error) {
        showError(error.message);
        return;
    }

    await loadMessages();
}

/* ==========================================
   DELETE MESSAGE
========================================== */

async function deleteMessage(id) {
    if (!confirm("Delete this message permanently?")) return;

    const { error } = await supabase
        .from("messages")
        .delete()
        .eq("id", id);

    if (error) {
        showError(error.message);
        return;
    }

    await loadMessages();
    await loadStats();
}

/* ==========================================
   VISITORS & ANALYTICS
========================================== */

const totalVisits = getElement("totalVisits");
const uniqueVisitors = getElement("uniqueVisitors");
const visitorsToday = getElement("visitorsToday");
const visitorsWeek = getElement("visitorsWeek");
const visitorsMonth = getElement("visitorsMonth");
const newVisitors = getElement("newVisitors");
const returningVisitors = getElement("returningVisitors");

const deviceBreakdown = getElement("deviceBreakdown");
const browserBreakdown = getElement("browserBreakdown");
const osBreakdown = getElement("osBreakdown");
const sourceBreakdown = getElement("sourceBreakdown");

const visitorRecords = getElement("visitorRecords");
const visitorStatus = getElement("visitorStatus");
const refreshVisitors = getElement("refreshVisitors");

let visitorAnalyticsLoaded = false;
let visitorAnalyticsLoading = false;

function countUniqueVisitors(records) {
    return new Set(
        records.map(record => record.visitor_id).filter(Boolean)
    ).size;
}

function countVisitorsFrom(records, startDate) {
    const filtered = records.filter(record =>
        new Date(record.created_at) >= startDate
    );

    return countUniqueVisitors(filtered);
}

function renderAnalyticsBreakdown(container, field, records) {
    if (!container) return;

    const counts = {};

    records.forEach(record => {
        const value = record[field] || "Unknown";

        counts[value] = (counts[value] || 0) + 1;
    });

    const entries = Object.entries(counts)
        .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
        container.innerHTML = "<p>No records available yet.</p>";
        return;
    }

    container.innerHTML = `
        <div class="analytics-breakdown">
            ${entries.map(([name, count]) => `
                <div class="analytics-row">
                    <span>${escapeHTML(name)}</span>
                    <strong>${count}</strong>
                </div>
            `).join("")}
        </div>
    `;
}

function renderSourceBreakdown(records) {
    if (!sourceBreakdown) return;

    const counts = {};

    records.forEach(record => {
        const source = record.referrer_host || "Direct";

        counts[source] = (counts[source] || 0) + 1;
    });

    const entries = Object.entries(counts)
        .sort((a, b) => b[1] - a[1]);

    if (!entries.length) {
        sourceBreakdown.innerHTML =
            "<p>No traffic sources available yet.</p>";
        return;
    }

    sourceBreakdown.innerHTML = `
        <div class="analytics-breakdown">
            ${entries.map(([name, count]) => `
                <div class="analytics-row">
                    <span>${escapeHTML(name)}</span>
                    <strong>${count} visits</strong>
                </div>
            `).join("")}
        </div>
    `;
}

function renderVisitorStatistics(records) {
    const now = new Date();

    const todayStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    const weekStart = new Date(todayStart);
    weekStart.setDate(weekStart.getDate() - 6);

    const monthStart = new Date(
        now.getFullYear(),
        now.getMonth(),
        1
    );

    const visitorPageViews = {};

    records.forEach(record => {
        if (!record.visitor_id) return;

        visitorPageViews[record.visitor_id] =
            (visitorPageViews[record.visitor_id] || 0) + 1;
    });

    const allUnique = Object.keys(visitorPageViews).length;

    const returning = Object.values(visitorPageViews)
        .filter(count => count > 1).length;

    const newCount = Math.max(0, allUnique - returning);

    if (totalVisits) {
        totalVisits.textContent = records.length;
    }

    if (uniqueVisitors) {
        uniqueVisitors.textContent = allUnique;
    }

    if (visitorsToday) {
        visitorsToday.textContent =
            countVisitorsFrom(records, todayStart);
    }

    if (visitorsWeek) {
        visitorsWeek.textContent =
            countVisitorsFrom(records, weekStart);
    }

    if (visitorsMonth) {
        visitorsMonth.textContent =
            countVisitorsFrom(records, monthStart);
    }

    if (newVisitors) {
        newVisitors.textContent = newCount;
    }

    if (returningVisitors) {
        returningVisitors.textContent = returning;
    }

    renderAnalyticsBreakdown(
        deviceBreakdown,
        "device_type",
        records
    );

    renderAnalyticsBreakdown(
        browserBreakdown,
        "browser",
        records
    );

    renderAnalyticsBreakdown(
        osBreakdown,
        "operating_system",
        records
    );

    renderSourceBreakdown(records);
}

function renderVisitorRecords(records) {
    if (!visitorRecords) return;

    if (!records.length) {
        visitorRecords.innerHTML = `
            <tr>
                <td colspan="6">No visitor records found yet.</td>
            </tr>
        `;
        return;
    }

    visitorRecords.innerHTML = records.map(record => {
        const date = new Date(record.created_at);

        return `
            <tr>
                <td>${escapeHTML(date.toLocaleString())}</td>

                <td>${escapeHTML(record.page_path || "/")}</td>

                <td>${escapeHTML(record.device_type || "Unknown")}</td>

                <td>${escapeHTML(record.browser || "Unknown")}</td>

                <td>${escapeHTML(record.operating_system || "Unknown")}</td>

                <td>${escapeHTML(record.referrer_host || "Direct")}</td>
            </tr>
        `;
    }).join("");
}

async function loadVisitorAnalytics() {
    if (visitorAnalyticsLoading) return;

    visitorAnalyticsLoading = true;

    if (visitorStatus) {
        visitorStatus.textContent = "Loading visitor analytics...";
    }

    if (visitorRecords) {
        visitorRecords.innerHTML = `
            <tr>
                <td colspan="6">Loading visitor records...</td>
            </tr>
        `;
    }

    try {
        const { data, error } = await supabase
            .from("site_visits")
            .select(`
                id,
                visitor_id,
                session_id,
                page_path,
                page_title,
                referrer_host,
                device_type,
                browser,
                operating_system,
                created_at
            `)
            .order("created_at", { ascending: false })
            .limit(5000);

        if (error) throw error;

        const records = data || [];

        renderVisitorStatistics(records);
        renderVisitorRecords(records);

        visitorAnalyticsLoaded = true;

        if (visitorStatus) {
            visitorStatus.textContent =
                `Showing ${records.length} recent page-view records.`;
        }

    } catch (error) {
        console.error("Visitor analytics error:", error);

        if (visitorStatus) {
            visitorStatus.textContent =
                "Could not load visitor analytics: " + error.message;
        }

        if (visitorRecords) {
            visitorRecords.innerHTML = `
                <tr>
                    <td colspan="6">
                        Unable to load visitor records.
                        Check your Supabase table and admin permissions.
                    </td>
                </tr>
            `;
        }

    } finally {
        visitorAnalyticsLoading = false;
    }
}

/* ==========================================
   VISITOR ANALYTICS NAVIGATION
========================================== */

const visitorsLink = document.querySelector(
    '[data-page="visitors"]'
);

if (visitorsLink) {
    visitorsLink.addEventListener("click", () => {
        loadVisitorAnalytics();
    });
}

if (refreshVisitors) {
    refreshVisitors.addEventListener("click", () => {
        loadVisitorAnalytics();
    });
}

/* ==========================================
   INITIALIZE ADMIN DASHBOARD
========================================== */

async function initializeAdmin() {
    console.log("Mr Naths Concept Admin starting...");

    const tasks = [
        loadStats(),
        loadProjects(),
        loadProfile(),
        loadServices(),
        loadTestimonials(),
        loadMessages()
    ];

    const results = await Promise.allSettled(tasks);

    results.forEach((result, index) => {
        if (result.status === "rejected") {
            console.error(
                `Admin loading task ${index + 1} failed:`,
                result.reason
            );
        }
    });

    console.log("Mr Naths Concept Admin ready.");
}

/* ==========================================
   MOBILE SIDEBAR AUTO-CLOSE
========================================== */

document.querySelectorAll(".sidebar-menu a[data-page]").forEach(link => {

    link.addEventListener("click", function () {

        // Close the sidebar after selecting a page
        const sidebar = document.getElementById("sidebar");

        if (sidebar) {
            sidebar.classList.remove("open");
        }

    });

});

if (session) {
    initializeAdmin();
}
