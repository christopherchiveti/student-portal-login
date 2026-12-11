// Page elements.
const studentForm = document.querySelector("#student-form");
const studentList = document.querySelector("#student-list");
const totalStudentCount = document.querySelector("#total-students");
const emptyState = document.querySelector("#empty-state");
const searchInput = document.querySelector("#student-search");
const formHeading = document.querySelector("#form-heading");
const saveButton = document.querySelector("#save-button");
const cancelButton = document.querySelector("#cancel-button");
const formMessage = document.querySelector("#form-message");
const authScreen = document.querySelector("#auth-screen");
const studentApp = document.querySelector("#student-app");
const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");
const loginMessage = document.querySelector("#login-message");
const registerMessage = document.querySelector("#register-message");
const existingAccountPrompt = document.querySelector("#existing-account-prompt");
const profileForm = document.querySelector("#profile-form");
const profileMessage = document.querySelector("#profile-message");
const gradingForm = document.querySelector("#grading-form");
const settingsForm = document.querySelector("#settings-form");
const appStatus = document.querySelector("#app-status");

// Each student's records are stored under that student's own browser key.
const studentRecordsStorageKey = "student-manager-records";
const schoolDataStorageKey = "student-manager-school-data";
const studentAccountsStorageKey = "student-manager-accounts";
const activeAccountSessionKey = "student-manager-active-account";

// Subjects available to Kenyan secondary students using the 8-4-4 curriculum.
const KENYA_844_SUBJECTS = [
    { name: "English", group: "Compulsory", required: true },
    { name: "Kiswahili", group: "Compulsory", required: true },
    { name: "Mathematics", group: "Compulsory", required: true },
    { name: "Biology", group: "Sciences" },
    { name: "Chemistry", group: "Sciences" },
    { name: "Physics", group: "Sciences" },
    { name: "General Science", group: "Sciences" },
    { name: "Geography", group: "Humanities" },
    { name: "History and Government", group: "Humanities" },
    { name: "Christian Religious Education (CRE)", group: "Humanities" },
    { name: "Islamic Religious Education (IRE)", group: "Humanities" },
    { name: "Hindu Religious Education (HRE)", group: "Humanities" },
    { name: "Agriculture", group: "Applied and Technical" },
    { name: "Art and Design", group: "Applied and Technical" },
    { name: "Aviation Technology", group: "Applied and Technical" },
    { name: "Building Construction", group: "Applied and Technical" },
    { name: "Business Studies", group: "Applied and Technical" },
    { name: "Computer Studies", group: "Applied and Technical" },
    { name: "Drawing and Design", group: "Applied and Technical" },
    { name: "Electricity", group: "Applied and Technical" },
    { name: "Electronics", group: "Applied and Technical" },
    { name: "Home Science", group: "Applied and Technical" },
    { name: "Metalwork", group: "Applied and Technical" },
    { name: "Power Mechanics", group: "Applied and Technical" },
    { name: "Woodwork", group: "Applied and Technical" },
    { name: "Arabic", group: "Languages and Arts" },
    { name: "French", group: "Languages and Arts" },
    { name: "German", group: "Languages and Arts" },
    { name: "Kenyan Sign Language", group: "Languages and Arts" },
    { name: "Music", group: "Languages and Arts" }
];
let accounts = loadAccounts();
let currentAccount = null;
let students = [];
let schoolData = emptySchoolData();
let editingId = null;

// Start with an empty set of school records for a new student account.
function emptySchoolData() {
    return {
        classes: [],
        subjects: [],
        sessions: [],
        grades: [],
        schoolName: "",
        curriculumSeeded: false
    };
}

function accountStorageKey(storageName) {
    return currentAccount ? `${storageName}:${currentAccount.id}` : null;
}

// Read each saved account and supply defaults for fields added in newer versions.
function loadAccounts() {
    try {
        const saved = JSON.parse(localStorage.getItem(studentAccountsStorageKey) || "[]");
        return Array.isArray(saved)
            ? saved.filter((account) =>
                account &&
                typeof account.id === "string" &&
                typeof account.name === "string" &&
                typeof account.email === "string" &&
                typeof account.salt === "string" &&
                typeof account.passwordHash === "string"
            ).map((account) => ({
                ...account,
                admissionNumber: account.admissionNumber || "",
                school: account.school || "",
                dateOfBirth: account.dateOfBirth || "",
                gender: account.gender || "",
                form: account.form || "",
                stream: account.stream || "",
                guardianName: account.guardianName || "",
                guardianPhone: account.guardianPhone || "",
                address: account.address || "",
                phone: account.phone || "",
                subjects: Array.isArray(account.subjects) ? account.subjects : []
            }))
            : [];
    } catch (error) {
        console.error("Could not read student accounts:", error);
        return [];
    }
}

function saveAccounts() {
    try {
        localStorage.setItem(studentAccountsStorageKey, JSON.stringify(accounts));
        return true;
    } catch (error) {
        console.error("Could not save student accounts:", error);
        return false;
    }
}

function emailIsAlreadyUsed(email, exceptAccountId = "") {
    return accounts.some((account) =>
        account.id !== exceptAccountId && account.email.toLowerCase() === email
    );
}

function admissionNumberIsAlreadyUsed(admissionNumber, exceptAccountId = "") {
    const normalizedNumber = admissionNumber.toLowerCase();
    return accounts.some((account) =>
        account.id !== exceptAccountId &&
        account.admissionNumber.toLowerCase() === normalizedNumber
    );
}

// Student and school data use a separate browser-storage key for each account.
function loadStudentRecords() {
    try {
        const key = accountStorageKey(studentRecordsStorageKey);
        if (!key) return [];
        const saved = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(saved)
            ? saved.filter((student) =>
                student &&
                typeof student.id === "string" &&
                typeof student.name === "string" &&
                typeof student.email === "string" &&
                typeof student.course === "string"
            ).map((student) => ({
                ...student,
                phone: typeof student.phone === "string" ? student.phone : ""
            }))
            : [];
    } catch (error) {
        console.error("Could not read saved student records:", error);
        return [];
    }
}

function loadSchoolData() {
    try {
        const key = accountStorageKey(schoolDataStorageKey);
        if (!key) return emptySchoolData();
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        const validRecords = (records) => Array.isArray(records)
            ? records.filter((record) =>
                record && typeof record.id === "string" && typeof record.name === "string"
            )
            : [];
        const validGrades = Array.isArray(saved.grades)
            ? saved.grades.filter((grade) =>
                grade &&
                typeof grade.id === "string" &&
                typeof grade.studentId === "string" &&
                typeof grade.subjectId === "string" &&
                typeof grade.grade === "string"
            )
            : [];
        return {
            classes: validRecords(saved.classes),
            subjects: validRecords(saved.subjects),
            sessions: validRecords(saved.sessions),
            grades: validGrades,
            schoolName: typeof saved.schoolName === "string" ? saved.schoolName : "",
            curriculumSeeded: Boolean(saved.curriculumSeeded)
        };
    } catch (error) {
        console.error("Could not read saved school data:", error);
        return emptySchoolData();
    }
}

function saveSchoolData() {
    try {
        const key = accountStorageKey(schoolDataStorageKey);
        if (!key) throw new Error("No student account is signed in.");
        localStorage.setItem(key, JSON.stringify(schoolData));
        return true;
    } catch (error) {
        console.error("Could not save school data:", error);
        setStatus("Could not save. Check browser storage and try again.", true);
        return false;
    }
}

function setStatus(message, isError) {
    appStatus.textContent = message;
    appStatus.style.color = isError ? "#b34a4a" : "#367552";
}

function saveStudentRecords() {
    try {
        const key = accountStorageKey(studentRecordsStorageKey);
        if (!key) throw new Error("No student account is signed in.");
        localStorage.setItem(key, JSON.stringify(students));
        return true;
    } catch (error) {
        console.error("Could not save student records:", error);
        formMessage.textContent = "Could not save your changes. Check browser storage and try again.";
        formMessage.style.color = "#b34a4a";
        return false;
    }
}

function showMessage(message, isError) {
    formMessage.textContent = message;
    formMessage.style.color = isError ? "#b34a4a" : "#367552";
}

// Show the matching students in the list.
function renderStudents() {
    const query = searchInput.value.trim().toLowerCase();
    const matchingStudents = students.filter((student) =>
        [student.name, student.email, student.course, student.phone]
            .some((value) => value.toLowerCase().includes(query))
    );

    studentList.replaceChildren();
    totalStudentCount.textContent = String(students.length);
    updateGradeOptions();
    emptyState.hidden = matchingStudents.length > 0;
    emptyState.textContent = students.length === 0
        ? "No students yet. Add your first student using the form."
        : "No students match your search.";

    matchingStudents.forEach((student) => {
        const row = document.createElement("tr");
        const studentCell = document.createElement("td");
        const courseCell = document.createElement("td");
        const phoneCell = document.createElement("td");
        const actionsCell = document.createElement("td");
        const name = document.createElement("span");
        const email = document.createElement("span");
        const actions = document.createElement("div");
        const editButton = document.createElement("button");
        const deleteButton = document.createElement("button");

        name.className = "student-name";
        name.textContent = student.name;
        email.className = "student-email";
        email.textContent = student.email;
        studentCell.append(name, email);
        courseCell.textContent = student.course;
        phoneCell.textContent = student.phone || "—";

        actions.className = "row-actions";
        editButton.className = "text-button";
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.setAttribute("aria-label", `Edit ${student.name}`);
        editButton.addEventListener("click", () => editStudent(student.id));

        deleteButton.className = "text-button delete";
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.setAttribute("aria-label", `Delete ${student.name}`);
        deleteButton.addEventListener("click", () => deleteStudent(student.id));

        actions.append(editButton, deleteButton);
        actionsCell.append(actions);
        row.append(studentCell, courseCell, phoneCell, actionsCell);
        studentList.append(row);
    });

    renderGrades();
}

// Return the student form to its "add" state.
function resetForm() {
    studentForm.reset();
    editingId = null;
    formHeading.textContent = "Add a student";
    saveButton.textContent = "Add student";
    cancelButton.hidden = true;
}

function editStudent(id) {
    const student = students.find((item) => item.id === id);
    if (!student) return;

    studentForm.elements.name.value = student.name;
    studentForm.elements.email.value = student.email;
    studentForm.elements.course.value = student.course;
    studentForm.elements.phone.value = student.phone;
    editingId = id;
    formHeading.textContent = "Edit student";
    saveButton.textContent = "Save changes";
    cancelButton.hidden = false;
    showMessage("", false);
    studentForm.elements.name.focus();
}

function deleteStudent(id) {
    const student = students.find((item) => item.id === id);
    if (!student || !window.confirm(`Delete ${student.name} from the list?`)) return;

    const previousStudents = students;
    students = students.filter((item) => item.id !== id);
    if (!saveStudentRecords()) {
        students = previousStudents;
        return;
    }

    if (editingId === id) resetForm();
    renderStudents();
    showMessage(`${student.name} was removed.`, false);
}

studentForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const student = {
        name: studentForm.elements.name.value.trim(),
        email: studentForm.elements.email.value.trim(),
        course: studentForm.elements.course.value.trim(),
        phone: studentForm.elements.phone.value.trim()
    };

    if (!student.name || !student.email || !student.course) {
        showMessage("Please fill in the required fields.", true);
        return;
    }

    const emailTaken = students.some((item) =>
        item.email.toLowerCase() === student.email.toLowerCase() && item.id !== editingId
    );
    if (emailTaken) {
        showMessage("That email is already on the student list.", true);
        studentForm.elements.email.focus();
        return;
    }

    const previousStudents = students;
    if (editingId) {
        students = students.map((item) =>
            item.id === editingId ? { ...item, ...student } : item
        );
    } else {
        students = [...students, { id: createId(), ...student }];
    }

    if (!saveStudentRecords()) {
        students = previousStudents;
        return;
    }

    const message = editingId ? "Student details updated." : "Student added.";
    resetForm();
    renderStudents();
    showMessage(message, false);
});

function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

// Draw classes, subjects, and sessions, then refresh their dashboard counts.
function renderSchoolData() {
    const lists = {
        classes: document.querySelector("#classes-list"),
        subjects: document.querySelector("#subjects-list"),
        sessions: document.querySelector("#sessions-list")
    };

    Object.keys(lists).forEach((kind) => {
        const list = lists[kind];
        list.replaceChildren();
        schoolData[kind].forEach((record) => {
            const row = document.createElement("li");
            const name = document.createElement("span");
            const remove = document.createElement("button");
            row.className = "record-row";
            name.textContent = record.name;
            remove.className = "text-button delete";
            remove.type = "button";
            remove.textContent = record.required ? "Required" : "Delete";
            remove.setAttribute("aria-label", `Delete ${record.name}`);
            if (record.required) {
                remove.disabled = true;
                remove.title = "Compulsory subject";
            } else {
                remove.addEventListener("click", () => removeRecord(kind, record.id));
            }
            row.append(name, remove);
            list.append(row);
        });
    });

    document.querySelector("#total-classes").textContent = String(schoolData.classes.length);
    document.querySelector("#total-subjects").textContent = String(schoolData.subjects.length);
    document.querySelector("#total-sessions").textContent = String(schoolData.sessions.length);
    document.querySelector("#school-label").textContent =
        schoolData.schoolName || (currentAccount ? currentAccount.school : "School Management");
    document.querySelector("#school-name").value = schoolData.schoolName;
    updateGradeOptions();
    renderGrades();
}

function addRecord(kind, name) {
    const normalizedName = name.trim();
    const exists = schoolData[kind].some((record) =>
        record.name.toLowerCase() === normalizedName.toLowerCase()
    );
    if (exists) {
        setStatus(`That ${singularName(kind)} already exists.`, true);
        return false;
    }

    const previousRecords = schoolData[kind];
    schoolData[kind] = [...previousRecords, { id: createId(), name: normalizedName }];
    if (!saveSchoolData()) {
        schoolData[kind] = previousRecords;
        return false;
    }

    renderSchoolData();
    setStatus(`${singularName(kind)} added.`, false);
    return true;
}

function singularName(kind) {
    return { classes: "class", subjects: "subject", sessions: "session" }[kind];
}

function removeRecord(kind, id) {
    const previousRecords = schoolData[kind];
    schoolData[kind] = previousRecords.filter((record) => record.id !== id);
    if (!saveSchoolData()) {
        schoolData[kind] = previousRecords;
        return;
    }

    renderSchoolData();
    setStatus("Record removed.", false);
}

function updateGradeOptions() {
    const studentSelect = document.querySelector("#grade-student");
    const subjectSelect = document.querySelector("#grade-subject");
    const oldStudent = studentSelect.value;
    const oldSubject = subjectSelect.value;

    studentSelect.replaceChildren(new Option("Choose a student", ""));
    subjectSelect.replaceChildren(new Option("Choose a subject", ""));
    students.forEach((student) => {
        studentSelect.add(new Option(student.name, student.id));
    });
    schoolData.subjects.forEach((subject) => {
        subjectSelect.add(new Option(subject.name, subject.id));
    });
    studentSelect.value = oldStudent;
    subjectSelect.value = oldSubject;
}

// Render saved grades using their linked student and subject names.
function renderGrades() {
    const list = document.querySelector("#grades-list");
    if (!list) return;

    list.replaceChildren();
    schoolData.grades.forEach((grade) => {
        const student = students.find((item) => item.id === grade.studentId);
        const subject = schoolData.subjects.find((item) => item.id === grade.subjectId);
        const row = document.createElement("li");
        const label = document.createElement("span");
        const remove = document.createElement("button");
        row.className = "record-row";
        label.textContent = `${student ? student.name : "Unknown student"} · ${subject ? subject.name : "Unknown subject"}: ${grade.grade}`;
        remove.className = "text-button delete";
        remove.type = "button";
        remove.textContent = "Delete";
        remove.setAttribute("aria-label", `Delete grade for ${student ? student.name : "student"}`);
        remove.addEventListener("click", () => {
            const previousGrades = schoolData.grades;
            schoolData.grades = previousGrades.filter((item) => item.id !== grade.id);
            if (!saveSchoolData()) {
                schoolData.grades = previousGrades;
                return;
            }
            renderGrades();
            setStatus("Grade removed.", false);
        });
        row.append(label, remove);
        list.append(row);
    });
}

// Password helpers: create a random salt and compare password hashes safely.
function bytesToHex(bytes) {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(value) {
    const bytes = new Uint8Array(value.length / 2);
    for (let index = 0; index < bytes.length; index += 1) {
        bytes[index] = Number.parseInt(value.slice(index * 2, index * 2 + 2), 16);
    }
    return bytes;
}

function createSalt() {
    const salt = new Uint8Array(16);
    window.crypto.getRandomValues(salt);
    return bytesToHex(salt);
}

async function hashPassword(password, salt) {
    if (!window.crypto || !window.crypto.subtle) {
        throw new Error("Secure password hashing is not available in this browser.");
    }

    // Keep only a salted password hash in storage, never the entered password.
    const key = await window.crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(password),
        "PBKDF2",
        false,
        ["deriveBits"]
    );
    const result = await window.crypto.subtle.deriveBits({
        name: "PBKDF2",
        salt: hexToBytes(salt),
        iterations: 120000,
        hash: "SHA-256"
    }, key, 256);
    return bytesToHex(new Uint8Array(result));
}

function hashesMatch(first, second) {
    if (first.length !== second.length) return false;
    let difference = 0;
    for (let index = 0; index < first.length; index += 1) {
        difference |= first.charCodeAt(index) ^ second.charCodeAt(index);
    }
    return difference === 0;
}

function showAuthMessage(element, message, isError) {
    element.textContent = message;
    element.style.color = isError ? "#b34a4a" : "#367552";
}

// Fill in the signed-in student's personal profile and edit form.
function renderProfile() {
    if (!currentAccount) return;

    const initials = currentAccount.name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

    document.querySelector("#profile-initials").textContent = initials;
    document.querySelector("#profile-name").textContent = currentAccount.name;
    document.querySelector("#profile-student-id").textContent =
        `Student ID: ${currentAccount.admissionNumber || currentAccount.id.slice(0, 8).toUpperCase()}`;
    document.querySelector("#profile-email").textContent = currentAccount.email;
    document.querySelector("#profile-admission").textContent = currentAccount.admissionNumber || "Not provided";
    document.querySelector("#profile-school").textContent = currentAccount.school || "Not provided";
    document.querySelector("#profile-dob").textContent = currentAccount.dateOfBirth || "Not provided";
    document.querySelector("#profile-gender").textContent = currentAccount.gender || "Not provided";
    document.querySelector("#profile-course").textContent = [
        currentAccount.form,
        currentAccount.stream
    ].filter(Boolean).join(" · ") || "Not provided";
    document.querySelector("#profile-phone").textContent = currentAccount.phone || "Not provided";
    document.querySelector("#profile-guardian").textContent = currentAccount.guardianName || "Not provided";
    document.querySelector("#profile-guardian-phone").textContent = currentAccount.guardianPhone || "Not provided";
    document.querySelector("#profile-address").textContent = currentAccount.address || "Not provided";
    document.querySelector("#profile-subject-list").textContent =
        currentAccount.subjects.join(", ") || "No subjects selected";
    document.querySelector("#profile-name-input").value = currentAccount.name;
    document.querySelector("#profile-admission-input").value = currentAccount.admissionNumber;
    document.querySelector("#profile-school-input").value = currentAccount.school;
    document.querySelector("#profile-email-input").value = currentAccount.email;
    document.querySelector("#profile-dob-input").value = currentAccount.dateOfBirth;
    document.querySelector("#profile-gender-input").value = currentAccount.gender;
    document.querySelector("#profile-form-input").value = currentAccount.form;
    document.querySelector("#profile-stream-input").value = currentAccount.stream;
    document.querySelector("#profile-phone-input").value = currentAccount.phone || "";
    document.querySelector("#profile-guardian-input").value = currentAccount.guardianName;
    document.querySelector("#profile-guardian-phone-input").value = currentAccount.guardianPhone;
    document.querySelector("#profile-address-input").value = currentAccount.address;
    renderSubjectChoices(
        document.querySelector("#profile-subjects"),
        currentAccount.subjects,
        "profile"
    );
    document.querySelector("#account-name-label").textContent = currentAccount.name;
}

function renderSubjectChoices(container, selectedSubjects, inputIdPrefix) {
    const selected = new Set(selectedSubjects);
    const knownSubjects = new Set(KENYA_844_SUBJECTS.map((subject) => subject.name.toLowerCase()));
    const extraSubjects = schoolData.subjects
        .filter((subject) => !knownSubjects.has(subject.name.toLowerCase()))
        .map((subject) => ({ name: subject.name, group: "Other school subjects" }));
    const subjectsToShow = [...KENYA_844_SUBJECTS, ...extraSubjects];
    subjectsToShow.filter((subject) => subject.required)
        .forEach((subject) => selected.add(subject.name));
    const groups = new Map();
    subjectsToShow.forEach((subject) => {
        if (!groups.has(subject.group)) groups.set(subject.group, []);
        groups.get(subject.group).push(subject);
    });

    container.replaceChildren();
    groups.forEach((subjects, groupName) => {
        const group = document.createElement("div");
        const heading = document.createElement("h3");
        group.className = "subject-group";
        heading.textContent = groupName;
        group.append(heading);

        subjects.forEach((subject) => {
            const label = document.createElement("label");
            const checkbox = document.createElement("input");
            const text = document.createElement("span");
            checkbox.type = "checkbox";
            checkbox.name = "subjects";
            checkbox.value = subject.name;
            checkbox.id = `${inputIdPrefix}-subject-${subject.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
            checkbox.checked = selected.has(subject.name);
            checkbox.defaultChecked = selected.has(subject.name);
            checkbox.disabled = Boolean(subject.required);
            text.textContent = subject.name;
            label.className = "subject-option";
            label.htmlFor = checkbox.id;
            label.append(checkbox, text);
            group.append(label);
        });

        container.append(group);
    });
}

function selectedSubjects(formElement) {
    return Array.from(formElement.querySelectorAll('input[name="subjects"]:checked'))
        .map((checkbox) => checkbox.value);
}

function ensureCurriculumSubjects() {
    if (schoolData.curriculumSeeded) {
        if (!schoolData.schoolName && currentAccount) {
            schoolData.schoolName = currentAccount.school;
            saveSchoolData();
        }
        return;
    }

    const knownNames = new Set(schoolData.subjects.map((subject) => subject.name.toLowerCase()));
    const catalogSubjects = KENYA_844_SUBJECTS
        .filter((subject) => !knownNames.has(subject.name.toLowerCase()))
        .map((subject) => ({
            id: createId(),
            name: subject.name,
            group: subject.group,
            required: Boolean(subject.required)
        }));
    schoolData.subjects = [...schoolData.subjects, ...catalogSubjects];
    if (!schoolData.schoolName && currentAccount) {
        schoolData.schoolName = currentAccount.school;
    }
    schoolData.curriculumSeeded = true;
    saveSchoolData();
}

// Load only the data that belongs to the student who just signed in.
function openStudentManager(account) {
    try {
        sessionStorage.setItem(activeAccountSessionKey, account.id);
    } catch (error) {
        console.error("Could not save the sign-in session:", error);
        showAuthMessage(loginMessage, "Your browser could not start a sign-in session.", true);
        return false;
    }

    currentAccount = account;
    students = loadStudentRecords();
    schoolData = loadSchoolData();
    ensureCurriculumSubjects();
    editingId = null;
    searchInput.value = "";
    authScreen.hidden = true;
    studentApp.hidden = false;
    loginForm.reset();
    registerForm.reset();
    showAuthMessage(loginMessage, "", false);
    showAuthMessage(registerMessage, "", false);
    existingAccountPrompt.hidden = true;
    renderProfile();
    renderSchoolData();
    renderStudents();
    showPage("profile");
    return true;
}

function restoreStudentSession() {
    try {
        const accountId = sessionStorage.getItem(activeAccountSessionKey);
        const account = accounts.find((item) => item.id === accountId);
        if (account) openStudentManager(account);
    } catch (error) {
        console.error("Could not restore the student session:", error);
    }
}

function showPage(pageName) {
    document.querySelectorAll(".app-view").forEach((view) => {
        view.hidden = view.id !== `view-${pageName}`;
    });
    document.querySelectorAll(".nav-link").forEach((link) => {
        const active = link.dataset.view === pageName;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
    });
    setStatus("", false);
    if (pageName === "profile") renderProfile();
    if (pageName === "students") renderStudents();
}

cancelButton.addEventListener("click", () => {
    resetForm();
    showMessage("Editing cancelled.", false);
});

searchInput.addEventListener("input", renderStudents);

// Check the saved password hash before opening a student's account.
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAuthMessage(loginMessage, "", false);
    const email = loginForm.elements.email.value.trim().toLowerCase();
    const password = loginForm.elements.password.value;
    const account = accounts.find((item) => item.email.toLowerCase() === email);
    if (!account) {
        showAuthMessage(loginMessage, "No student account uses that email. Register first.", true);
        return;
    }

    try {
        const passwordHash = await hashPassword(password, account.salt);
        if (!hashesMatch(passwordHash, account.passwordHash)) {
            showAuthMessage(loginMessage, "That password is not correct.", true);
            return;
        }
        openStudentManager(account);
    } catch (error) {
        console.error("Could not verify the student password:", error);
        showAuthMessage(loginMessage, "Could not verify your password. Please try again.", true);
    }
});

// Create the account first, then open its private student profile.
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAuthMessage(registerMessage, "", false);
    existingAccountPrompt.hidden = true;
    const account = {
        id: createId(),
        name: registerForm.elements.name.value.trim(),
        email: registerForm.elements.email.value.trim().toLowerCase(),
        admissionNumber: registerForm.elements.admissionNumber.value.trim(),
        school: registerForm.elements.school.value.trim(),
        dateOfBirth: registerForm.elements.dateOfBirth.value,
        gender: registerForm.elements.gender.value,
        form: registerForm.elements.gradeLevel.value,
        stream: registerForm.elements.stream.value.trim(),
        phone: registerForm.elements.phone.value.trim(),
        guardianName: registerForm.elements.guardianName.value.trim(),
        guardianPhone: registerForm.elements.guardianPhone.value.trim(),
        address: registerForm.elements.address.value.trim(),
        subjects: selectedSubjects(registerForm),
        salt: "",
        passwordHash: ""
    };

    if (emailIsAlreadyUsed(account.email)) {
        showAuthMessage(registerMessage, "An account with that email already exists. Please sign in.", true);
        existingAccountPrompt.hidden = false;
        return;
    }
    if (admissionNumberIsAlreadyUsed(account.admissionNumber)) {
        showAuthMessage(registerMessage, "That admission number is already registered.", true);
        existingAccountPrompt.hidden = false;
        return;
    }

    try {
        account.salt = createSalt();
        account.passwordHash = await hashPassword(registerForm.elements.password.value, account.salt);
    } catch (error) {
        console.error("Could not create the student account:", error);
        showAuthMessage(registerMessage, "Could not create your account in this browser. Please try again.", true);
        return;
    }

    // Hashing takes time, so check again in case another registration just finished.
    if (emailIsAlreadyUsed(account.email) || admissionNumberIsAlreadyUsed(account.admissionNumber)) {
        showAuthMessage(registerMessage, "This email or admission number is already registered.", true);
        existingAccountPrompt.hidden = false;
        return;
    }

    const previousAccounts = accounts;
    accounts = [...accounts, account];
    if (!saveAccounts()) {
        accounts = previousAccounts;
        showAuthMessage(registerMessage, "Could not save your account. Check browser storage and try again.", true);
        return;
    }

    openStudentManager(account);
});

// Update the signed-in student's own details and subject choices.
profileForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!currentAccount) return;

    const updatedAccount = {
        ...currentAccount,
        name: profileForm.elements.name.value.trim(),
        admissionNumber: profileForm.elements.admissionNumber.value.trim(),
        school: profileForm.elements.school.value.trim(),
        email: profileForm.elements.email.value.trim().toLowerCase(),
        dateOfBirth: profileForm.elements.dateOfBirth.value,
        gender: profileForm.elements.gender.value,
        form: profileForm.elements.gradeLevel.value,
        stream: profileForm.elements.stream.value.trim(),
        phone: profileForm.elements.phone.value.trim(),
        guardianName: profileForm.elements.guardianName.value.trim(),
        guardianPhone: profileForm.elements.guardianPhone.value.trim(),
        address: profileForm.elements.address.value.trim(),
        subjects: selectedSubjects(profileForm)
    };
    const emailTaken = emailIsAlreadyUsed(updatedAccount.email, currentAccount.id);
    if (emailTaken) {
        showAuthMessage(profileMessage, "Another student is already using that email.", true);
        return;
    }
    const admissionNumberTaken = admissionNumberIsAlreadyUsed(
        updatedAccount.admissionNumber,
        currentAccount.id
    );
    if (admissionNumberTaken) {
        showAuthMessage(profileMessage, "Another student is already using that admission number.", true);
        return;
    }

    const previousAccounts = accounts;
    accounts = accounts.map((account) =>
        account.id === currentAccount.id ? updatedAccount : account
    );
    if (!saveAccounts()) {
        accounts = previousAccounts;
        showAuthMessage(profileMessage, "Could not save your details. Check browser storage and try again.", true);
        return;
    }

    currentAccount = updatedAccount;
    renderProfile();
    showAuthMessage(profileMessage, "Your details have been saved.", false);
});

// Connect menu items and quick actions to their matching pages.
document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => showPage(link.dataset.view));
});

document.querySelectorAll('a[href="#login-email"]').forEach((link) => {
    link.addEventListener("click", () => document.querySelector("#login-email").focus());
});

document.querySelectorAll(".quick-action").forEach((button) => {
    button.addEventListener("click", () => {
        const pageName = button.dataset.go;
        showPage(pageName);
        if (pageName === "students") document.querySelector("#student-name").focus();
        else document.querySelector(`#${pageName === "classes" ? "class-name" : "subject-name"}`).focus();
    });
});

document.querySelectorAll(".entity-form[data-kind]").forEach((entityForm) => {
    entityForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const added = addRecord(entityForm.dataset.kind, entityForm.elements.name.value);
        if (added) entityForm.reset();
    });
});

gradingForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const grade = {
        id: createId(),
        studentId: gradingForm.elements.student.value,
        subjectId: gradingForm.elements.subject.value,
        grade: gradingForm.elements.grade.value.trim()
    };
    const previousGrades = schoolData.grades;
    schoolData.grades = [...previousGrades, grade];
    if (!saveSchoolData()) {
        schoolData.grades = previousGrades;
        return;
    }
    gradingForm.reset();
    renderGrades();
    setStatus("Grade saved.", false);
});

settingsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const previousName = schoolData.schoolName;
    schoolData.schoolName = settingsForm.elements.school.value.trim();
    if (!saveSchoolData()) {
        schoolData.schoolName = previousName;
        return;
    }
    renderSchoolData();
    setStatus("School name saved.", false);
});

document.querySelector("#logout-button").addEventListener("click", () => {
    try {
        sessionStorage.removeItem(activeAccountSessionKey);
    } catch (error) {
        console.error("Could not end the student session:", error);
        setStatus("Could not log out. Please close this browser tab.", true);
        return;
    }

    currentAccount = null;
    students = [];
    schoolData = emptySchoolData();
    studentApp.hidden = true;
    authScreen.hidden = false;
    loginForm.reset();
    registerForm.reset();
    showAuthMessage(loginMessage, "", false);
    showAuthMessage(registerMessage, "", false);
    document.querySelector("#login-email").focus();
});

renderSubjectChoices(
    document.querySelector("#curriculum-subjects"),
    [],
    "register"
);
restoreStudentSession();