type OpenAIResponse = {
  id?: string;
  output_text?: string;
  output?: Array<any>;
};

const els = {
  modelSelect: document.getElementById("model-select") as HTMLSelectElement,
  inputForm: document.getElementById("input-form") as HTMLFormElement,
  userInput: document.getElementById("user-input") as HTMLTextAreaElement,
  output: document.getElementById("output") as HTMLDivElement,
  copyBtn: document.getElementById("copy-btn") as HTMLButtonElement,
  status: document.getElementById("status") as HTMLSpanElement
};

const STORAGE_KEY = "openai-model-checker:selectedModel";

function getSelectedModel(): string {
  return els.modelSelect.value;
}

function setSelectedModel(m: string) {
  els.modelSelect.value = m;
  localStorage.setItem(STORAGE_KEY, m);
}

function restoreModel() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && Array.from(els.modelSelect.options).some(o => o.value === saved)) {
    els.modelSelect.value = saved;
  }
}

function setBusy(busy: boolean) {
  els.userInput.disabled = busy;
  (els.inputForm.querySelector("button[type=submit]") as HTMLButtonElement).disabled = busy;

  // ✅ 応答待ちのあいだは "Thinking..." を表示し、CSS アニメで点滅させる
  if (busy) {
    els.status.textContent = "Thinking...";
    els.status.classList.add("blink");
  } else {
    els.status.textContent = "";
    els.status.classList.remove("blink");
  }
}

function escapeHtml(s: string) {
  const div = document.createElement("div");
  div.innerText = s;
  return div.innerHTML;
}

function extractText(json: OpenAIResponse): string {
  if (!json) return "";
  if (typeof json.output_text === "string" && json.output_text.trim().length > 0) {
    return json.output_text;
  }
  const texts: string[] = [];
  const outputs = (json as any).output;
  if (Array.isArray(outputs)) {
    for (const item of outputs) {
      if (typeof item?.content === "string") {
        texts.push(item.content);
      } else if (Array.isArray(item?.content)) {
        for (const part of item.content) {
          if (typeof part === "string") texts.push(part);
          else if (typeof part?.text === "string") texts.push(part.text);
          else if (typeof part?.content === "string") texts.push(part.content);
        }
      } else if (typeof item?.text === "string") {
        texts.push(item.text);
      }
    }
  }
  return texts.join("\n").trim();
}

async function callOpenAI(prompt: string, model: string): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  const baseUrl = process.env.OPENAI_BASE_URL || "https://api.openai.com/v1";
  if (!apiKey) {
    throw new Error(
      "Missing OPENAI_API_KEY. Create .env from .env.sample and set your API key."
    );
  }
  const res = await fetch(`${baseUrl}/responses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model,
      input: prompt
    })
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(`HTTP ${res.status}: ${msg}`);
  }
  const data: OpenAIResponse = await res.json();
  const text = extractText(data);
  return text || "[No text output returned]";
}

function appendExchange(user: string, assistant: string) {
  const html = `
    <div class="block">
      <div class="msg msg-user">
        <div class="role">You</div>
        <div class="bubble">${escapeHtml(user)}</div>
      </div>
      <div class="msg msg-assistant">
        <div class="role">Model</div>
        <div class="bubble">${assistant ? escapeHtml(assistant) : "<em>(no content)</em>"}</div>
      </div>
    </div>
  `;
  els.output.insertAdjacentHTML("beforeend", html);
  els.output.scrollTo({ top: els.output.scrollHeight, behavior: "smooth" });
}

function wireUI() {
  restoreModel();

  els.modelSelect.addEventListener("change", () => {
    setSelectedModel(els.modelSelect.value);
    const badge = document.getElementById("current-model")!;
    badge.textContent = els.modelSelect.value;
  });

  els.inputForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = els.userInput.value.trim();
    if (!text) return;

    const model = getSelectedModel();
    setBusy(true);
    try {
      const answer = await callOpenAI(text, model);
      appendExchange(text, answer);
      els.userInput.value = "";
      els.userInput.focus();
    } catch (err: any) {
      appendExchange(text, `Error: ${err?.message ?? String(err)}`);
    } finally {
      setBusy(false);
    }
  });

  els.copyBtn.addEventListener("click", async () => {
    const rawText = Array.from(els.output.querySelectorAll(".msg-assistant .bubble"))
      .map(el => (el as HTMLElement).innerText)
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(rawText);
      els.copyBtn.classList.add("ok");
      els.copyBtn.setAttribute("aria-label", "Copied!");
      setTimeout(() => {
        els.copyBtn.classList.remove("ok");
        els.copyBtn.setAttribute("aria-label", "Copy all model outputs");
      }, 1400);
    } catch {
      alert("Copy failed");
    }
  });

  (document.getElementById("current-model") as HTMLSpanElement).textContent =
    els.modelSelect.value;
}

document.addEventListener("DOMContentLoaded", wireUI);
