// A real DOM input layered over the canvas, so typing works on every device.

export class AnswerInput {
  private readonly input: HTMLInputElement;

  constructor(stage: HTMLElement, onSubmit: (value: string) => void) {
    this.input = document.createElement("input");
    this.input.className = "answer";
    this.input.autocomplete = "off";
    this.input.spellcheck = false;
    this.input.maxLength = 10;
    this.input.setAttribute("aria-label", "Your answer");
    stage.appendChild(this.input);

    this.input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      if (this.input.value.trim() === "") return;
      onSubmit(this.input.value);
    });
    // Keep the field focused while playing; clicks on the canvas shouldn't steal it.
    this.input.addEventListener("blur", () => {
      if (!this.input.hidden) setTimeout(() => this.input.focus(), 0);
    });
  }

  show(): void {
    this.input.hidden = false;
    this.input.value = "";
    this.input.focus();
  }

  hide(): void {
    this.input.hidden = true;
    this.input.blur();
  }

  clear(): void {
    this.input.value = "";
  }

  shake(): void {
    this.input.classList.remove("shake");
    void this.input.offsetWidth; // restart the CSS animation
    this.input.classList.add("shake");
  }
}
