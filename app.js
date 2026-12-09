
const SUPABASE_URL = "https://krpbpgzflphmlizjoqax.supabase.co";
const SUPABASE_KEY = "sb_publishable_xQkqIuASQK2_V5iHIxaEDw__Vv2GZE7";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const $ = id => document.getElementById(id);

let profile = {
  name: "",
  contact: "",
  year: null,
  pages: null
};

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.toggle("active", screen.id === id);
  });

  window.scrollTo(0, 0);
}

function showMessage(message) {
  alert(message);
}

async function getUser() {
  const { data, error } = await db.auth.getSession();

  if (error) throw error;

  if (data.session?.user) {
    return data.session.user;
  }

  const result = await db.auth.signInAnonymously();

  if (result.error) {
    throw result.error;
  }

  return result.data.user;
}

async function saveProfile() {
  const user = await getUser();

  const record = {
    user_id: user.id,
    display_name: profile.name,
    contact_info: profile.contact,
    account_created_year: profile.year,
    page_count: profile.pages,
    updated_at: new Date().toISOString()
  };

  const { error } = await db
    .from("fg_profiles")
    .upsert(record, {
      onConflict: "user_id"
    });

  if (error) throw error;
}

async function loadProfile() {
  const { data: session } = await db.auth.getSession();

  const user = session.session?.user;

  if (!user) return false;

  const { data, error } = await db
    .from("fg_profiles")
    .select("display_name, contact_info, account_created_year, page_count")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (!data) return false;

  profile = {
    name: data.display_name || "",
    contact: data.contact_info || "",
    year: data.account_created_year ?? null,
    pages: data.page_count ?? null
  };

  displayProfile();

  return true;
}

function displayProfile() {
  $("profileName").textContent = profile.name;
  $("profileInitial").textContent =
    profile.name.charAt(0).toUpperCase() || "G";

  $("profileYear").textContent =
    profile.year ?? "Not provided";

  $("profilePages").textContent =
    profile.pages ?? "Not provided";
}

// STEP 1: ENTER DETAILS

$("detailsForm").addEventListener("submit", event => {
  event.preventDefault();

  profile.name = $("accountName").value.trim();
  profile.contact = $("contactInfo").value.trim();

  const year = Number($("accountYear").value);
  const pages = Number($("pageCount").value);

  const currentYear = new Date().getFullYear();

  if (!profile.name || !profile.contact) {
    showMessage("Please enter your name and contact information.");
    return;
  }

  if (!Number.isInteger(year) ||
      year < 2004 || year > currentYear) {
    showMessage("Please enter a valid account creation year.");
    return;
  }

  if (!Number.isInteger(pages) || pages < 0) {
    showMessage("Please enter a valid Page count.");
    return;
  }

  profile.year = year;
  profile.pages = pages;

  $("confirmName").textContent = profile.name;
  $("confirmContact").textContent = profile.contact;
  $("confirmYear").textContent = profile.year;
  $("confirmPages").textContent = profile.pages;

  showScreen("confirmScreen");
});

// GO BACK AND EDIT

$("backButton").addEventListener("click", () => {
  $("accountName").value = profile.name;
  $("contactInfo").value = profile.contact;
  $("accountYear").value = profile.year;
  $("pageCount").value = profile.pages;

  showScreen("loginScreen");
});

// STEP 2: SAVE TO SUPABASE

$("confirmButton").addEventListener("click", async () => {
  const button = $("confirmButton");

  button.disabled = true;
  button.textContent = "Submitting...";

  try {
    await saveProfile();

    displayProfile();

    showScreen("redirectScreen");

    setTimeout(() => {
      showScreen("completeScreen");
    }, 1600);

  } catch (error) {
    console.error("Facebook Grow error:", error);

    showMessage(
      "Unable to save your profile.\n\n" +
      error.message +
      "\n\nCheck that Anonymous Sign-Ins are enabled in Supabase."
    );

  } finally {
    button.disabled = false;
    button.textContent = "Submit details";
  }
});

// OPEN FACEBOOK

$("openFacebookButton").addEventListener("click", () => {
  window.location.href = "https://www.facebook.com/";
});

// VIEW PROFILE

$("viewProfileButton").addEventListener("click", () => {
  displayProfile();
  showScreen("profileScreen");
});

// EDIT PROFILE

$("editProfileButton").addEventListener("click", () => {
  $("accountName").value = profile.name;
  $("contactInfo").value = profile.contact;
  $("accountYear").value = profile.year;
  $("pageCount").value = profile.pages;

  showScreen("loginScreen");
});

// RESTORE RETURNING USER

async function restoreUser() {
  try {
    const found = await loadProfile();

    if (found) {
      showScreen("profileScreen");
    }

  } catch (error) {
    console.error("Profile restoration failed:", error);
  }
}

restoreUser();
