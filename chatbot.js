(() => {
  const scriptUrl = document.currentScript?.src || window.location.href;
  const knowledgeUrl = new URL("chatbot-knowledge.json", scriptUrl);
  const apiUrl = window.THP_CHAT_API_URL || "";
  const phoneLink = "tel:+17139815151";
  const phoneText = "(713) 981-5151";
  const history = [];
  let lastMentionedItem = null;
  let knowledgePromise;

  const styles = document.createElement("style");
  styles.textContent = `
    .thp-chat-launcher, .thp-chat-panel, .thp-chat-panel * { box-sizing: border-box; }
    .thp-chat-launcher, .thp-chat-panel { font-family: "Trebuchet MS", "Segoe UI", sans-serif; }
    .thp-chat-launcher {
      position: fixed; z-index: 10000; right: 1.25rem; bottom: 1.25rem;
      min-width: 5.5rem; min-height: 3.25rem; padding: 0.8rem 1.1rem;
      border: 2px solid #d99a47; border-radius: 999px;
      background: #a62125; color: #fffdf8; box-shadow: 0 8px 22px rgb(37 33 30 / 24%);
      font: inherit; font-weight: 800; cursor: pointer;
    }
    .thp-chat-launcher:hover { background: #79191d; }
    .thp-chat-panel {
      position: fixed; z-index: 10001; right: 1.25rem; bottom: 5.4rem;
      display: flex; width: min(390px, calc(100vw - 2rem));
      height: min(610px, calc(100dvh - 7rem)); min-height: 350px;
      flex-direction: column; overflow: hidden;
      border: 1px solid #d9c7aa; border-radius: 1rem;
      background: #fffdf8; color: #25211e; box-shadow: 0 18px 55px rgb(37 33 30 / 28%);
    }
    .thp-chat-panel[hidden] { display: none; }
    .thp-chat-header {
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 0.9rem 1rem; background: #a62125; color: #fffdf8;
    }
    .thp-chat-header h2 {
      margin: 0; font: 700 1.1rem/1.2 Georgia, "Times New Roman", serif;
    }
    .thp-chat-close {
      display: grid; width: 2.5rem; height: 2.5rem; flex: 0 0 2.5rem;
      place-items: center; border: 1px solid #ffe0aa; border-radius: 50%;
      background: transparent; color: #fffdf8; font: 1.5rem/1 sans-serif; cursor: pointer;
    }
    .thp-chat-close:hover { background: #79191d; }
    .thp-chat-intro {
      margin: 0; padding: 0.7rem 1rem 0.35rem; color: #51483f; font-size: 0.84rem;
    }
    .thp-chat-suggestions {
      display: flex; padding: 0.35rem 1rem 0.65rem; flex-wrap: wrap; gap: 0.4rem;
    }
    .thp-chat-suggestion {
      padding: 0.45rem 0.65rem; border: 1px solid #c9a264; border-radius: 999px;
      background: #fff8e9; color: #25211e; font: inherit; font-size: 0.78rem;
      line-height: 1.3; text-align: left; cursor: pointer;
    }
    .thp-chat-suggestion:hover { background: #f3e5ca; }
    .thp-chat-log {
      display: flex; min-height: 0; margin: 0; padding: 0.75rem 1rem;
      flex: 1; flex-direction: column; gap: 0.65rem; overflow-y: auto;
      border-top: 1px solid #eee1cb; border-bottom: 1px solid #eee1cb;
      list-style: none; overscroll-behavior: contain;
    }
    .thp-chat-message {
      max-width: 90%; padding: 0.65rem 0.8rem; border-radius: 0.8rem;
      font-size: 0.9rem; line-height: 1.45; white-space: pre-wrap; overflow-wrap: anywhere;
    }
    .thp-chat-message--assistant {
      align-self: flex-start; border: 1px solid #eee1cb; border-bottom-left-radius: 0.2rem;
      background: #fff8e9; color: #25211e;
    }
    .thp-chat-message--user {
      align-self: flex-end; border-bottom-right-radius: 0.2rem;
      background: #a62125; color: #fffdf8;
    }
    .thp-chat-status {
      min-height: 1.25rem; margin: 0; padding: 0.2rem 1rem;
      color: #51483f; font-size: 0.76rem;
    }
    .thp-chat-form { display: flex; padding: 0.7rem; gap: 0.5rem; }
    .thp-chat-input {
      width: 100%; min-width: 0; min-height: 2.9rem; padding: 0.65rem 0.75rem;
      border: 1px solid #b8a78d; border-radius: 0.55rem;
      background: #fffdf8; color: #25211e; font: inherit; font-size: 0.92rem;
    }
    .thp-chat-send {
      min-width: 4.5rem; min-height: 2.9rem; padding: 0.55rem 0.75rem;
      border: 0; border-radius: 0.55rem; background: #a62125; color: #fffdf8;
      font: inherit; font-weight: 800; cursor: pointer;
    }
    .thp-chat-send:hover { background: #79191d; }
    .thp-chat-send:disabled { opacity: 0.65; cursor: wait; }
    .thp-chat-panel button:focus-visible, .thp-chat-panel input:focus-visible,
    .thp-chat-launcher:focus-visible { outline: 3px solid #d99a47; outline-offset: 3px; }
    .thp-chat-sr-only {
      position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
      overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
    }
    @media (max-width: 480px) {
      .thp-chat-launcher { right: 0.8rem; bottom: 0.8rem; }
      .thp-chat-panel {
        right: 0.6rem; bottom: 0.6rem; left: 0.6rem; width: auto;
        height: min(680px, calc(100dvh - 1.2rem)); min-height: 300px;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .thp-chat-panel, .thp-chat-launcher { scroll-behavior: auto; }
    }
  `;
  document.head.append(styles);

  const launcher = document.createElement("button");
  launcher.className = "thp-chat-launcher";
  launcher.type = "button";
  launcher.textContent = "Ask Us";
  launcher.setAttribute("aria-expanded", "false");
  launcher.setAttribute("aria-controls", "thp-chat-panel");
  launcher.setAttribute("aria-label", "Ask Texas Hamburger Palace a question");

  const panel = document.createElement("section");
  panel.className = "thp-chat-panel";
  panel.id = "thp-chat-panel";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.setAttribute("aria-labelledby", "thp-chat-title");
  panel.hidden = true;
  panel.innerHTML = `
    <header class="thp-chat-header">
      <h2 id="thp-chat-title">Ask Texas Hamburger Palace</h2>
      <button class="thp-chat-close" type="button" aria-label="Close chat">×</button>
    </header>
    <p class="thp-chat-intro">Ask about the published menu, hours, or contact details. For allergies, please call to confirm.</p>
    <div class="thp-chat-suggestions" aria-label="Suggested questions">
      <button class="thp-chat-suggestion" type="button">What burgers do you offer?</button>
      <button class="thp-chat-suggestion" type="button">How much is the Texas Combo?</button>
      <button class="thp-chat-suggestion" type="button">What time do you close?</button>
    </div>
    <ol class="thp-chat-log" role="log" aria-live="polite" aria-relevant="additions text"></ol>
    <p class="thp-chat-status" role="status" aria-live="polite"></p>
    <form class="thp-chat-form">
      <label class="thp-chat-sr-only" for="thp-chat-input">Your question</label>
      <input class="thp-chat-input" id="thp-chat-input" name="question" type="text" maxlength="600" autocomplete="off" placeholder="Type a question…" required>
      <button class="thp-chat-send" type="submit">Send</button>
    </form>
  `;
  document.body.append(launcher, panel);

  const closeButton = panel.querySelector(".thp-chat-close");
  const form = panel.querySelector(".thp-chat-form");
  const input = panel.querySelector(".thp-chat-input");
  const sendButton = panel.querySelector(".thp-chat-send");
  const log = panel.querySelector(".thp-chat-log");
  const status = panel.querySelector(".thp-chat-status");

  function setStatus(message) {
    status.textContent = message;
  }

  function addMessage(role, text) {
    const message = document.createElement("li");
    message.className = `thp-chat-message thp-chat-message--${role}`;
    message.textContent = text;
    log.append(message);
    log.scrollTop = log.scrollHeight;
  }

  function openPanel() {
    panel.hidden = false;
    launcher.setAttribute("aria-expanded", "true");
    input.focus();
  }

  function closePanel() {
    panel.hidden = true;
    launcher.setAttribute("aria-expanded", "false");
    launcher.focus();
  }

  launcher.addEventListener("click", () => {
    if (panel.hidden) openPanel();
    else closePanel();
  });
  closeButton.addEventListener("click", closePanel);

  panel.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      event.preventDefault();
      closePanel();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = [...panel.querySelectorAll("button:not(:disabled), input:not(:disabled)")];
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  function normalize(value) {
    return value.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .replace(/\s+/g, " ");
  }

  function loadKnowledge() {
    if (!knowledgePromise) {
      knowledgePromise = fetch(knowledgeUrl)
        .then(response => {
          if (!response.ok) throw new Error(`Knowledge request returned ${response.status}`);
          return response.json();
        })
        .catch(error => {
          console.error("Could not load approved restaurant information.", error);
          return null;
        });
    }
    return knowledgePromise;
  }

  function getMenuItems(knowledge) {
    return knowledge.menu_categories.flatMap(category =>
      category.items.map(item => ({ ...item, category: category.name }))
    );
  }

  function findItem(question, items) {
    const query = normalize(question);
    return items
      .filter(item => query.includes(normalize(item.name)))
      .sort((a, b) => normalize(b.name).length - normalize(a.name).length)[0] || null;
  }

  function isPriceQuestion(question) {
    return /\b(price|prices|cost|costs|how much|what does .* cost)\b/i.test(question);
  }

  function contactPrompt(knowledge) {
    return `Please call ${knowledge.business.name} at ${knowledge.business.phone} for confirmation.`;
  }

  function fallbackAnswer(question, knowledge) {
    if (!knowledge) {
      return `I can't access the restaurant information right now. Please call ${phoneText} for confirmation.`;
    }

    const items = getMenuItems(knowledge);
    const query = normalize(question);
    const selectedItem = findItem(question, items);
    if (selectedItem) lastMentionedItem = selectedItem;
    const item = selectedItem || lastMentionedItem;
    const business = knowledge.business;

    if (/\b(allerg(y|ies)|allergen|cross contact|cross contamination)\b/i.test(question)) {
      if (!item) {
        return `The website doesn't publish complete allergen or cross-contact details. ${contactPrompt(knowledge)}`;
      }
      const documented = [];
      if (item.category === "Burgers") documented.push(knowledge.burger_default_toppings);
      if (item.description) documented.push(item.description);
      const details = documented.length
        ? `The menu documents for ${item.name}: ${documented.join(" ")} `
        : `The menu doesn't list ingredients for ${item.name}. `;
      return `${details}Complete allergen and cross-contact details aren't published, so please confirm directly with the restaurant. ${contactPrompt(knowledge)}`;
    }

    if (/\b(house dressings?|salad dressings?|dressings?)\b/i.test(question) &&
        /\b(which|what|options|available|price|cost|how much)\b/i.test(question)) {
      const dressings = knowledge.menu_categories.find(category => category.house_dressings)?.house_dressings || [];
      if (isPriceQuestion(question)) {
        return `The house dressings are ${dressings.join(", ")}. Separate dressing prices aren't listed. ${contactPrompt(knowledge)}`;
      }
      return `The listed house dressings are ${dressings.join(", ")}.`;
    }

    if (isPriceQuestion(question)) {
      const beverage = knowledge.menu_categories.find(category => category.name === "Drinks");
      const options = beverage?.items[0]?.description || "";
      const beverageNames = options.replace("Available options: ", "").replace(/\.$/, "").split(", ");
      const asksForBeverage = beverageNames.some(name => query.includes(normalize(name)));
      if (asksForBeverage) {
        return `${beverageNames.find(name => query.includes(normalize(name)))} is an option with the ${beverage.items[0].name}, listed at ${beverage.items[0].price}. Individual drink prices aren't listed.`;
      }
      if (item) return `${item.name} is listed at ${item.price}.`;
      if (/\b(ranch|italian|honey mustard|blue cheese)\b/i.test(question) && /\bdressing\b/i.test(question)) {
        return `Separate house dressing prices aren't listed. ${contactPrompt(knowledge)}`;
      }
      return `I can't identify which menu item's price you're asking about. Please check the menu or call ${phoneText}.`;
    }

    if (/\b(burgers?|patty|burger options)\b/i.test(question) &&
        /\b(which|what|offer|available|have|options|list)\b/i.test(question) &&
        !/\b(ingredient|include|contain|price|cost|how much)\b/i.test(question)) {
      const burgers = knowledge.menu_categories.find(category => category.name === "Burgers").items;
      return `The burgers listed are: ${burgers.map(menuItem => `${menuItem.name} (${menuItem.price})`).join("; ")}. ${knowledge.burger_default_toppings}`;
    }

    if (/\b(drinks?|beverages?)\b/i.test(question) &&
        /\b(which|what|offer|available|have|options|list)\b/i.test(question)) {
      const drink = knowledge.menu_categories.find(category => category.name === "Drinks").items[0];
      return `${drink.name} is ${drink.price}. ${drink.description}`;
    }

    if (/\b(hours?|open|close|closing|today|sunday|saturday)\b/i.test(question)) {
      return `The listed hours are ${business.hours.map(hours => `${hours.days}: ${hours.time}`).join("; ")}.`;
    }
    if (/\b(phone|call|telephone|number)\b/i.test(question)) {
      return `The restaurant phone number is ${business.phone}.`;
    }
    if (/\b(address|located|location|directions|where)\b/i.test(question)) {
      return `${business.address}. ${business.landmark}. ${business.address_variation}`;
    }
    if (/\bcater(ing)?\b/i.test(question)) {
      return `${business.services.find(service => /catering/i.test(service))} ${contactPrompt(knowledge)}`;
    }
    if (/\btake ?out\b/i.test(question)) {
      return `${business.services.find(service => /takeout/i.test(service))} ${contactPrompt(knowledge)}`;
    }
    if (/\b(website|web address|url)\b/i.test(question)) {
      return `The website listed on the About page is ${business.website}.`;
    }

    if (/\b(ingredient|ingredients|what's on|what is on|include|includes|contain|contains)\b/i.test(question)) {
      if (!item) {
        return `The menu only lists ingredients in some item descriptions and doesn't provide complete ingredient details. ${contactPrompt(knowledge)}`;
      }
      const documented = [];
      if (item.category === "Burgers") documented.push(knowledge.burger_default_toppings);
      if (item.description) documented.push(item.description);
      if (!documented.length) {
        return `The current menu doesn't list ingredients for ${item.name}. ${contactPrompt(knowledge)}`;
      }
      return `The menu documents for ${item.name}: ${documented.join(" ")}`;
    }

    if (/\b(thank you|thanks)\b/i.test(question)) return "You're welcome!";
    if (/^(hi|hello|hey)\b/i.test(question.trim())) {
      return "Hello! I can help with menu prices, listed ingredients, hours, and contact details.";
    }

    if (item && query.includes(normalize(item.name))) {
      return `${item.name} is listed at ${item.price}.${item.description ? ` ${item.description}` : ""}`;
    }
    return `I can't verify that from the information published on the site. ${contactPrompt(knowledge)}`;
  }

  async function ask(question) {
    const cleanQuestion = question.trim();
    if (!cleanQuestion || sendButton.disabled) return;
    addMessage("user", cleanQuestion);
    history.push({ role: "user", content: cleanQuestion });
    input.value = "";
    sendButton.disabled = true;
    setStatus("Checking the published restaurant information…");

    const knowledge = await loadKnowledge();
    if (knowledge) {
      const matchedItem = findItem(cleanQuestion, getMenuItems(knowledge));
      if (matchedItem) lastMentionedItem = matchedItem;
    }

    let responseText;
    let fallbackReason = "";
    if (apiUrl) {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 15_000);
      try {
        const response = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history.slice(-10) }),
          signal: controller.signal,
        });
        const payload = await response.json();
        if (!response.ok || typeof payload.reply !== "string") {
          throw new Error(payload.error || `Chat service returned ${response.status}`);
        }
        responseText = payload.reply;
      } catch (error) {
        fallbackReason = error.name === "AbortError"
          ? "The AI service is taking too long; using published website information."
          : "The AI service is unavailable; using published website information.";
      } finally {
        window.clearTimeout(timeout);
      }
    } else {
      fallbackReason = "AI service isn't connected yet; answering from published website information.";
    }

    if (!responseText) {
      responseText = fallbackAnswer(cleanQuestion, knowledge);
    }
    addMessage("assistant", responseText);
    history.push({ role: "assistant", content: responseText });
    if (history.length > 10) history.splice(0, history.length - 10);
    setStatus(fallbackReason);
    sendButton.disabled = false;
    input.focus();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    void ask(input.value);
  });

  panel.querySelectorAll(".thp-chat-suggestion").forEach(button => {
    button.addEventListener("click", () => void ask(button.textContent));
  });

  addMessage(
    "assistant",
    `Hi! Ask about the menu, hours, or contact details. For allergy questions, please call ${phoneText} to confirm.`
  );
})();
