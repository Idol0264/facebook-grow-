
const $ = id => document.getElementById(id);

let pendingEntry = null;
let encryptedEntry = null;
let profileInfo = {};

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.toggle("active", screen.id === id);
  });

  window.scrollTo(0, 0);
}

function encode(data) {
  return btoa(String.fromCharCode(...new Uint8Array(data)));
}

function decode(data) {
  return Uint8Array.from(atob(data), c => c.charCodeAt(0));
}

async function makeKey(passphrase, salt) {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(passphrase),
    "PBKDF2",
    false,
    ["deriveKey"]
  );

  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt,
      iterations: 310000,
      hash: "SHA-256"
    },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptEntry(data, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await makeKey(passphrase, salt);

  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(data))
  );

  return {
    salt: encode(salt),
    iv: encode(iv),
    ciphertext: encode(ciphertext)
  };
}

async function decryptEntry(entry, passphrase) {
  const salt = decode(entry.salt);
  const iv = decode(entry.iv);
  const ciphertext = decode(entry.ciphertext);

  const key = await makeKey(passphrase, salt);

  const result = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );

  return JSON.parse(
    new TextDecoder().decode(result)
  );
}

// FIRST SUBMIT
$("saveForm").addEventListener("submit", async event => {
  event.preventDefault();

  if (!crypto.subtle) {
    alert("Secure encryption requires HTTPS. Open this site through GitHub Pages.");
    return;
  }

  const passphrase = $("vaultPass").value;

  if (passphrase.length < 12) {
    alert("Your vault passphrase must contain at least 12 characters.");
    return;
  }

  const data = {
    name: $("accountName").value.trim(),
    email: $("accountEmail").value.trim(),
    password: $("accountPassword").value
  };

  try {
    const encrypted = await encryptEntry(data, passphrase);

    pendingEntry = {
      encrypted,
      passphrase,
      data
    };

    $("confirmName").textContent = data.name;
    $("confirmEmail").textContent = data.email;

    showScreen("confirmScreen");
  } catch {
    alert("Encryption failed. Please try again.");
  }
});

// GO BACK
$("editButton").addEventListener("click", () => {
  showScreen("saveScreen");
});

// SECOND SUBMIT
$("confirmButton").addEventListener("click", () => {
  if (!pendingEntry) return;

  encryptedEntry = pendingEntry.encrypted;

  profileInfo = {
    name: pendingEntry.data.name,
    email: pendingEntry.data.email
  };

  localStorage.setItem(
    "facebookGrowVault",
    JSON.stringify(encryptedEntry)
  );

  localStorage.setItem(
    "facebookGrowProfile",
    JSON.stringify(profileInfo)
  );

  $("accountPassword").value = "";
  $("vaultPass").value = "";

  $("savedName").textContent = profileInfo.name;
  $("savedEmail").textContent = profileInfo.email;
  $("userHeading").textContent = profileInfo.name;

  pendingEntry = null;

  showScreen("completeScreen");
});

// OPEN OFFICIAL FACEBOOK
$("facebookButton").addEventListener("click", () => {
  window.location.href = "https://www.facebook.com/";
});

// USER INFORMATION
$("detailsButton").addEventListener("click", () => {
  showScreen("informationScreen");
});

// SAVE USER-PROVIDED INFORMATION
$("updateInfo").addEventListener("click", () => {
  const year = Number($("creationYear").value);
  const pages = Number($("pageCount").value);

  if (year && (year < 2004 || year > new Date().getFullYear())) {
    alert("Enter a valid account creation year.");
    return;
  }

  if ($("pageCount").value !== "" && pages < 0) {
    alert("Enter a valid Page count.");
    return;
  }

  profileInfo.year = year || null;
  profileInfo.pages = $("pageCount").value === "" ? null : pages;

  localStorage.setItem(
    "facebookGrowProfile",
    JSON.stringify(profileInfo)
  );

  alert("Information saved.");
});

// REVEAL SAVED PASSWORD
$("revealButton").addEventListener("click", async () => {
  if (!encryptedEntry) {
    const stored = localStorage.getItem("facebookGrowVault");

    if (stored) {
      encryptedEntry = JSON.parse(stored);
    }
  }

  if (!encryptedEntry) {
    alert("No saved entry found on this device.");
    return;
  }

  try {
    const result = await decryptEntry(
      encryptedEntry,
      $("unlockPass").value
    );

    $("passwordResult").hidden = false;
    $("passwordResult").textContent =
      "Saved password: " + result.password;
  } catch {
    alert("Incorrect vault passphrase.");
  }
});

// RESTORE SAVED PROFILE
const storedProfile = localStorage.getItem("facebookGrowProfile");

if (storedProfile) {
  profileInfo = JSON.parse(storedProfile);

  $("savedName").textContent = profileInfo.name || "";
  $("savedEmail").textContent = profileInfo.email || "";
  $("userHeading").textContent = profileInfo.name || "Your Name";

  if (profileInfo.year) {
    $("creationYear").value = profileInfo.year;
  }

  if (profileInfo.pages !== null && profileInfo.pages !== undefined) {
    $("pageCount").value = profileInfo.pages;
  }
}

const storedVault = localStorage.getItem("facebookGrowVault");

if (storedVault) {
  encryptedEntry = JSON.parse(storedVault);
}
