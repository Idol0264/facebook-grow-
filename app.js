const SUPABASE_URL = "https://krpbpgzflphmlizjoqax.supabase.co";
const SUPABASE_KEY = "sb_publishable_xQkqIuASQK2_V5iHIxaEDw__Vv2GZE7";
const REDIRECT_URL = "ADD_YOUR_URL_HERE";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
let firstSubmission = { contact: "", feedback: "" };

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => screen.classList.toggle("active", screen.id === id));
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function normalize(value) {
  return value.trim().replace(/\s+/g, " ").normalize("NFKC").toLocaleLowerCase();
}
function validate(contact, feedback) {
  if (!contact || !feedback.trim()) return "Please complete both fields.";
  if (contact.length > 254) return "Your email or phone number is too long.";
  if (feedback.trim().length < 10) return "Please enter feedback with at least 10 characters.";
  if (feedback.trim().length > 5000) return "Your feedback is too long.";
  return "";
}

$("firstForm").addEventListener("submit", event => {
  event.preventDefault();
  const contact = $("firstContact").value.trim();
  const feedback = $("firstFeedback").value.trim();
  const problem = validate(contact, feedback);
  if (problem) { alert(problem); return; }
  firstSubmission = { contact, feedback };
  $("confirmContact").value = "";
  $("confirmFeedback").value = "";
  $("errorMessage").textContent = "";
  showScreen("confirmScreen");
});

$("backButton").addEventListener("click", () => {
  $("firstContact").value = firstSubmission.contact;
  $("firstFeedback").value = firstSubmission.feedback;
  showScreen("firstScreen");
});

$("confirmForm").addEventListener("submit", async event => {
  event.preventDefault();
  const confirmContact = $("confirmContact").value.trim();
  const confirmFeedback = $("confirmFeedback").value.trim();
  const problem = validate(confirmContact, confirmFeedback);
  if (problem) { $("errorMessage").textContent = problem; return; }

  if (normalize(firstSubmission.contact) !== normalize(confirmContact) || normalize(firstSubmission.feedback) !== normalize(confirmFeedback)) {
    $("errorMessage").textContent = "Your entries do not match. Please enter the same contact information and feedback you submitted first.";
    return;
  }

  const button = $("confirmButton");
  button.disabled = true;
  button.textContent = "Submitting...";
  $("errorMessage").textContent = "";
  showScreen("processingScreen");

  try {
    const { data, error } = await supabaseClient.functions.invoke("submit-matching-feedback", {
      body: { firstContact: firstSubmission.contact, firstFeedback: firstSubmission.feedback, confirmContact, confirmFeedback }
    });
    if (error) {
      let message = error.message || "Submission failed.";
      if (error.context && typeof error.context.json === "function") {
        try { const details = await error.context.json(); if (details.error) message = details.error; } catch (_) {}
      }
      throw new Error(message);
    }
    if (!data || data.success !== true) throw new Error(data?.error || "Your feedback could not be confirmed.");

    showScreen("successScreen");
    if (REDIRECT_URL !== "ADD_YOUR_URL_HERE" && /^https?:\/\//i.test(REDIRECT_URL)) {
      window.setTimeout(() => window.location.assign(REDIRECT_URL), 1800);
    }
  } catch (error) {
    console.error("Feedback submission error:", error);
    showScreen("confirmScreen");
    $("errorMessage").textContent = error.message || "Something went wrong. Please try again.";
  } finally {
    button.disabled = false;
    button.textContent = "Submit";
  }
});

$("continueButton").addEventListener("click", () => {
  if (REDIRECT_URL === "ADD_YOUR_URL_HERE" || !/^https?:\/\//i.test(REDIRECT_URL)) {
    alert("Your feedback was submitted successfully. The destination URL has not been added yet.");
    return;
  }
  window.location.assign(REDIRECT_URL);
});
