import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

// No StrictMode on purpose: this app counts real renders, and StrictMode
// intentionally double-invokes render in dev, which would distort the counts.
createRoot(document.getElementById("root")!).render(<App />);
