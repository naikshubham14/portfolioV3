import fs from "node:fs";
import path from "node:path";
import { PortfolioShell } from "@/components/layout/PortfolioShell";

export default function HomePage() {
  // Check portrait availability on the server to prevent 404 console errors.
  const portraitPath = path.join(process.cwd(), "public", "portrait.png");
  const hasPortrait = fs.existsSync(portraitPath);

  return <PortfolioShell hasPortrait={hasPortrait} />;
}
