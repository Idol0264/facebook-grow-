
const $ = id => document.getElementById(id);

let profile = {};

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.toggle("active", screen.id === id);
  });
  window.scrollTo(0, 0);
}

function saveData() {
  localStorage.setItem("facebookGrowProfile", JSON.stringify(profile));
}

function loadProfile() {
  try {
    profile = JSON.parse(
      localStorage.getItem("facebookGrowProfile") || "{}"
    );
  } catch {
    profile = {};
  }

  $("savedName").textContent = profile.name || "";
  $("savedEmail").textContent = profile.email || "";
  $("profileName").textContent = profile.name || "Your Account";
  $("creationYear").value = profile.year || "";
  $("pageCount").value =
    profile.pages === undefined || profile.pages === null
      ? "" : profile.pages;
}

// FIRST SUBMIT
$("detailsForm").addEventListener("submit", event => {
  event.preventDefault();

  profile.name = $("accountName").value.trim();
  profile.email = $("accountEmail").value.trim();

  if (!profile.name || !profile.email) return;

  $("confirmName").textContent = profile.name;
  $("confirmEmail").textContent = profile.email;

  showScreen("confirmScreen");
});

// EDIT DETAILS
$("editButton").addEventListener("click", () => {
  showScreen("loginScreen");
});

// SECOND SUBMIT
$("confirmButton").addEventListener("click", () => {
  if (!profile.name || !profile.email) return;

  saveData();
  loadProfile();

  showScreen("redirectScreen");

  setTimeout(() => {
    showScreen("completeScreen");
  }, 1600);
});

// OPEN OFFICIAL FACEBOOK
$("facebookButton").addEventListener("click", () => {
  window.open("https://www.facebook.com/", "_blank", "noopener");
});

// VIEW PROFILE
$("profileButton").addEventListener("click", () => {
  loadProfile();
  showScreen("profileScreen");
});

// SAVE PROFILE INFORMATION
$("saveProfile").addEventListener("click", () => {
  const yearInput = $("creationYear").value;
  const pagesInput = $("pageCount").value;

  const year = yearInput === "" ? null : Number(yearInput);
  const pages = pagesInput === "" ? null : Number(pagesInput);

  const currentYear = new Date().getFullYear();

  if (year !== null &&
      (!Number.isInteger(year) || year < 2004 || year > currentYear)) {
    alert("Please enter a valid account creation year.");
    return;
  }

  if (pages !== null &&
      (!Number.isInteger(pages) || pages < 0)) {
    alert("Please enter a valid Page count.");
    return;
  }

  profile.year = year;
  profile.pages = pages;

  saveData();
  alert("Profile information saved successfully.");
});

// BACK TO COMPLETION
$("backButton").addEventListener("click", () => {
  showScreen("completeScreen");
});

// RESTORE SAVED PROFILE
loadProfile();
