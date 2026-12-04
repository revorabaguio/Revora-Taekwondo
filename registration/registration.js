const firebaseConfig = {
  apiKey: "AIzaSyAsUsSsu6WiM-sHlB2Zh2_6fg9Ksa6P-p4",
  authDomain: "revora-5cd5c.firebaseapp.com",
  databaseURL:
    "https://revora-5cd5c-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "revora-5cd5c",
  storageBucket: "revora-5cd5c.firebasestorage.app",
  messagingSenderId: "895392977223",
  appId: "1:895392977223:web:a2e6ab37280849f817fc62",
  measurementId: "G-T4QHNK43BT",
};

const MAX_FILE_SIZE = 500 * 1024;

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const birthDateInput = document.querySelector("#birth-date");
emailjs.init("10kA5ET-aKzg3Ynkj");
const ageInput = document.querySelector("#age");
const registrationForm = document.querySelector("#registration-form");
const submitBtn = document.querySelector("#submit-btn");
const studentPhotoInput = document.querySelector("#student-photo");
const psaDocumentInput = document.querySelector("#psa-document");

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function updateAge() {
  if (!birthDateInput.value) {
    ageInput.value = "";
    return;
  }

  const [year, month, day] = birthDateInput.value.split("-").map(Number);
  const birthDate = new Date(year, month - 1, day);
  const today = new Date();
  const isValidDate =
    birthDate.getFullYear() === year &&
    birthDate.getMonth() === month - 1 &&
    birthDate.getDate() === day;

  if (!isValidDate || birthDate > today) {
    ageInput.value = "";
    return;
  }

  let age = today.getFullYear() - year;
  const birthdayHasPassed =
    today.getMonth() > month - 1 ||
    (today.getMonth() === month - 1 && today.getDate() >= day);

  if (!birthdayHasPassed) {
    age -= 1;
  }

  ageInput.value = String(age);
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function validateFileSize(file, fieldName) {
  if (file.size > MAX_FILE_SIZE) {
    return `${fieldName} is too large (${formatFileSize(file.size)}). Maximum size is ${formatFileSize(MAX_FILE_SIZE)}.`;
  }
  return null;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = (error) => reject(error);
  });
}

async function getFilesBase64() {
  const files = {};
  if (studentPhotoInput.files[0]) {
    const sizeError = validateFileSize(studentPhotoInput.files[0], "Photo");
    if (sizeError) throw new Error(sizeError);
    files.studentPhoto = {
      name: studentPhotoInput.files[0].name,
      type: studentPhotoInput.files[0].type,
      data: await fileToBase64(studentPhotoInput.files[0]),
    };
  }
  if (psaDocumentInput.files[0]) {
    const sizeError = validateFileSize(
      psaDocumentInput.files[0],
      "PSA Document",
    );
    if (sizeError) throw new Error(sizeError);
    files.psaDocument = {
      name: psaDocumentInput.files[0].name,
      type: psaDocumentInput.files[0].type,
      data: await fileToBase64(psaDocumentInput.files[0]),
    };
  }
  return files;
}

birthDateInput.max = formatLocalDate(new Date());
birthDateInput.addEventListener("input", updateAge);
birthDateInput.addEventListener("change", updateAge);

document.querySelectorAll(".file-input").forEach((input) => {
  input.addEventListener("change", () => {
    const fileName = input.files[0]?.name;
    const uploadControl = document.querySelector(
      `.upload-control[for="${input.id}"]`,
    );
    const nameElement = uploadControl.querySelector(".file-name");

    nameElement.textContent = fileName || nameElement.dataset.empty;
  });
});

const nameFieldIds = [
  "student-first-name",
  "student-middle-name",
  "student-last-name",
  "nickname",
  "guardian-first-name",
  "guardian-middle-name",
  "guardian-last-name",
];

nameFieldIds.forEach((id) => {
  const field = document.querySelector(`#${id}`);
  if (field) {
    field.addEventListener("input", () => {
      field.value = field.value.replace(/\d/g, "");
    });
  }
});

const contactInput = document.querySelector("#student-contact");
if (contactInput) {
  contactInput.addEventListener("input", () => {
    contactInput.value = contactInput.value.replace(/[a-zA-Z]/g, "");
  });
}

function clearErrors() {
  registrationForm.querySelectorAll("[required]").forEach((field) => {
    field.style.borderColor = "";
    field.style.boxShadow = "";
    if (field.type === "radio") {
      const option = field.closest(".session-option");
      if (option) {
        option.style.borderColor = "";
        option.style.boxShadow = "";
      }
    }
  });
}

function highlightInvalid(field) {
  if (field.type === "radio") {
    const option = field.closest(".session-option");
    if (option) {
      option.style.borderColor = "var(--red)";
      option.style.boxShadow = "0 0 0 3px rgba(228, 1, 50, 0.1)";
    }
    return;
  }
  field.style.borderColor = "var(--red)";
  field.style.boxShadow = "0 0 0 3px rgba(228, 1, 50, 0.1)";
}

function getFieldLabel(field) {
  const label = document.querySelector(`label[for="${field.id}"]`);
  if (label) {
    return label.textContent.replace(/\s*\*+\s*$/, "").trim();
  }
  return field.name || field.id;
}

function validateForm() {
  const requiredFields = registrationForm.querySelectorAll("[required]");
  for (const field of requiredFields) {
    if (field.type === "radio") {
      const checked = registrationForm.querySelector(
        `input[name="${field.name}"]:checked`,
      );
      if (!checked) {
        return {
          valid: false,
          field,
          label: getFieldLabel(field) || field.name,
        };
      }
    } else if (!field.value.trim()) {
      return {
        valid: false,
        field,
        label: getFieldLabel(field),
      };
    }
  }

  const email = document.querySelector("#student-email");
  if (
    email &&
    email.value.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim())
  ) {
    return {
      valid: false,
      field: email,
      label: "Email address",
      message: "Please enter a valid email address.",
    };
  }

  const contact = document.querySelector("#student-contact");
  if (
    contact &&
    contact.value.trim() &&
    !/^\+?[\d\s()-]{7,}$/.test(contact.value.trim())
  ) {
    return {
      valid: false,
      field: contact,
      label: "Contact number",
      message: "Please enter a valid contact number.",
    };
  }

  return { valid: true };
}

registrationForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  clearErrors();

  const result = validateForm();

  if (!result.valid) {
    const swalTarget = result.field.closest(".field") || result.field;
    swalTarget.scrollIntoView({ behavior: "smooth", block: "center" });

    highlightInvalid(result.field);

    Swal.fire({
      icon: "error",
      title: "Missing required field",
      text: result.message || `Please fill in the ${result.label} field.`,
      confirmButtonColor: "#e40132",
      confirmButtonText: "OK",
    });
    result.field.focus();
    return;
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML =
    'Submitting...<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align: middle; margin-left: 6px;"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';

  try {
    const formData = new FormData(registrationForm);
    const data = Object.fromEntries(formData);

    // Calculate age from birth date (since age input is disabled)
    if (data.birthDate) {
      const [year, month, day] = data.birthDate.split("-").map(Number);
      const today = new Date();
      let age = today.getFullYear() - year;
      const birthdayHasPassed =
        today.getMonth() > month - 1 ||
        (today.getMonth() === month - 1 && today.getDate() >= day);
      if (!birthdayHasPassed) age -= 1;
      data.age = age;
    }

    // Remove file inputs from data (we'll add base64 versions)
    delete data.studentPhoto;
    delete data.psaDocument;
    const files = await getFilesBase64();
    if (files.studentPhoto) data.studentPhoto = files.studentPhoto;
    if (files.psaDocument) data.psaDocument = files.psaDocument;

    data.createdAt = serverTimestamp();

    const docRef = await push(ref(db, "registrations"), data);

    // Send confirmation emails via EmailJS
    try {
      const emailData = {
        to_email: data.studentEmail,
        to_name: data.studentFirstName + " " + data.studentLastName,
        studentFirstName: data.studentFirstName,
        studentMiddleName: data.studentMiddleName || "",
        studentLastName: data.studentLastName,
        nickname: data.nickname || "N/A",
        birthDate: data.birthDate,
        age: data.age,
        gender: data.gender,
        address: data.address,
        studentContact: data.studentContact,
        studentEmail: data.studentEmail,
        guardianFirstName: data.guardianFirstName,
        guardianMiddleName: data.guardianMiddleName || "",
        guardianLastName: data.guardianLastName,
        relationship: data.relationship,
        guardianContact: data.guardianContact,
        guardianEmail: data.guardianEmail || "N/A",
        sessions: data.sessions,
        studentPhotoStatus: data.studentPhoto
          ? "Submitted (" + data.studentPhoto.name + ")"
          : "Not provided",
        psaDocumentStatus: data.psaDocument
          ? "Submitted (" + data.psaDocument.name + ")"
          : "Not provided",
        registrationId: docRef.id,
        submittedAt: new Date().toLocaleString("en-PH", {
          timeZone: "Asia/Manila",
        }),
      };
      // Send to student
      if (data.studentEmail) {
        await emailjs.send("service_m1ng9ra", "template_x78706b", {
          ...emailData,
          subject: "Registration Confirmation - Revora Taekwondo Gym",
        });
      }
      // Send to guardian
      // if (data.guardianEmail) {
      //   await emailjs.send('service_m1ng9ra', 'template_x78706b', {
      //     ...emailData,
      //     to_email: data.guardianEmail,
      //     to_name: data.guardianFirstName + ' ' + data.guardianLastName,
      //     subject: 'Registration Confirmation - Revora Taekwondo Gym'
      //   });
      // }
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
    }

    Swal.fire({
      icon: "success",
      title: "Registration submitted!",
      text: "Thank you for registering with Revora Taekwondo Gym. We'll be in touch soon.",
      confirmButtonColor: "#e40132",
      confirmButtonText: "Great",
    }).then(() => {
      registrationForm.reset();
      ageInput.value = "";
      document.querySelectorAll(".file-name").forEach((el) => {
        el.textContent = el.dataset.empty;
      });
      submitBtn.disabled = false;
      submitBtn.innerHTML =
        'Submit registration<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align: middle; margin-left: 6px;"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
    });
  } catch (error) {
    console.error("Error saving registration:", error);
    Swal.fire({
      icon: "error",
      title: "Submission failed",
      text: error.message || "Please try again or contact us directly.",
    });
    submitBtn.disabled = false;
    submitBtn.innerHTML =
      'Submit registration<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align: middle; margin-left: 6px;"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>';
  }
});
