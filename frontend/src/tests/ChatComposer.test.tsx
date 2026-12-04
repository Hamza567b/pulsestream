import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChatComposer } from "../ChatPanel";

describe("ChatComposer", () => {
  it("disables send for blank input", () => {
    render(<ChatComposer onSend={() => {}} />);
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
  it("sends trimmed text and clears the field", async () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);
    await userEvent.type(screen.getByLabelText("Message"), "  gg  {enter}");
    expect(onSend).toHaveBeenCalledWith("gg");
    expect(screen.getByLabelText("Message")).toHaveValue("");
  });
});
