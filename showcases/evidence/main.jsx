import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { RoleProvider } from "../native/evidence/role";
import { Current } from "../native/evidence/components/review/ReviewWorkspace.stories";
import "../native/evidence/index.css";
import "./screen.css";

// Native components receive the repository's existing design fixture. No account,
// review record, or external model service is created by this browser preview.
window.fetch = async () =>
  Response.json({ items: [], data: [], success: true });
createRoot(document.getElementById("root")).render(
  <MemoryRouter>
    <RoleProvider>{Current.render()}</RoleProvider>
  </MemoryRouter>,
);
