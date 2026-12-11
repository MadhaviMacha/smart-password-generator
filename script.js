"use strict";

(() => {
  const characterSets = {
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    numbers: "0123456789",
    symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?",
  };

  const passwordOutput = document.querySelector("#password-output");
  const lengthSlider = document.querySelector("#length-slider");
  const lengthValue = document.querySelector("#length-value");
  const strengthLabel = document.querySelector("#strength-label");
  const strengthMeter = document.querySelector("#strength-meter");
  const optionMessage = document.querySelector("#option-message");
  const copyButton = document.querySelector("#copy-button");
  const generateButton = document.querySelector("#generate-button");
  const toast = document.querySelector("#toast");
  const toastMessage = document.querySelector("#toast-message");
  const toastDismiss = document.querySelector("#toast-dismiss");
  const toggles = Object.keys(characterSets).map((key) =>
    document.querySelector(`#${key}`),
  );
  let toastTimer;

  function secureRandomInt(max) {
    if (!Number.isSafeInteger(max) || max < 1) {
      throw new RangeError("A positive character set size is required.");
    }

    if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
      throw new Error("Secure random number generation is not available.");
    }

    const range = 0x100000000;
    const limit = Math.floor(range / max) * max;
    const randomValue = new Uint32Array(1);

    do {
      window.crypto.getRandomValues(randomValue);
    } while (randomValue[0] >= limit);

    return randomValue[0] % max;
  }

  function getActiveSets() {
    return toggles
      .filter((toggle) => toggle.checked)
      .map((toggle) => characterSets[toggle.id]);
  }

  function updateStrength(passwordLength, poolSize, setCount) {
    const entropy = passwordLength * Math.log2(poolSize);
    let level = 1;
    let label = "Weak";

    if (entropy >= 80 && passwordLength >= 14 && setCount >= 3) {
      level = 4;
      label = "Strong";
    } else if (entropy >= 58 && passwordLength >= 12 && setCount >= 2) {
      level = 3;
      label = "Good";
    } else if (entropy >= 40) {
      level = 2;
      label = "Fair";
    }

    strengthLabel.textContent = label;
    strengthLabel.dataset.level = String(level);
    strengthMeter.dataset.level = String(level);
    strengthMeter.setAttribute("aria-valuenow", String(level));
    strengthMeter.setAttribute("aria-valuetext", label);
  }

  function generatePassword() {
    const activeSets = getActiveSets();
    const passwordLength = Number(lengthSlider.value);

    if (activeSets.length === 0) {
      optionMessage.textContent = "Select at least one character type.";
      return;
    }

    if (passwordLength < activeSets.length) {
      optionMessage.textContent =
        "Password length must fit at least one character from each selected type.";
      return;
    }

    try {
      const pool = activeSets.join("");
      const characters = activeSets.map(
        (set) => set[secureRandomInt(set.length)],
      );

      while (characters.length < passwordLength) {
        characters.push(pool[secureRandomInt(pool.length)]);
      }

      for (let index = characters.length - 1; index > 0; index -= 1) {
        const swapIndex = secureRandomInt(index + 1);
        [characters[index], characters[swapIndex]] = [
          characters[swapIndex],
          characters[index],
        ];
      }

      passwordOutput.textContent = characters.join("");
      lengthValue.textContent = String(passwordLength);
      optionMessage.textContent = "";
      updateStrength(passwordLength, pool.length, activeSets.length);
    } catch (error) {
      passwordOutput.textContent = "Unable to generate securely";
      strengthLabel.textContent = "Unavailable";
      strengthLabel.removeAttribute("data-level");
      strengthMeter.removeAttribute("data-level");
      strengthMeter.setAttribute("aria-valuenow", "0");
      optionMessage.textContent = error.message;
    }
  }

  function hideToast() {
    window.clearTimeout(toastTimer);
    toast.classList.remove("is-visible", "is-error");
    toast.setAttribute("aria-hidden", "true");
  }

  function showToast(message, isError) {
    window.clearTimeout(toastTimer);
    toastMessage.textContent = message;
    toast.classList.toggle("is-error", isError);
    toast.classList.add("is-visible");
    toast.setAttribute("aria-hidden", "false");
    toastTimer = window.setTimeout(hideToast, 2800);
  }

  toggles.forEach((toggle) => {
    toggle.addEventListener("change", () => {
      if (getActiveSets().length === 0) {
        toggle.checked = true;
        optionMessage.textContent = "At least one character type must stay selected.";
        return;
      }

      generatePassword();
    });
  });

  lengthSlider.addEventListener("input", generatePassword);
  generateButton.addEventListener("click", generatePassword);
  toastDismiss.addEventListener("click", hideToast);

  copyButton.addEventListener("click", async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("Clipboard access is unavailable in this browser context.");
      }

      await navigator.clipboard.writeText(passwordOutput.textContent);
      showToast("Copied to clipboard!", false);
    } catch {
      showToast("Copy failed. Select and copy the password manually.", true);
    }
  });

  generatePassword();
})();
