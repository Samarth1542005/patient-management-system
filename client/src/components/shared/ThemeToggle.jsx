import { Sun, Moon } from "lucide-react";
import { useTheme } from "../../context/useTheme";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const Icon = theme === "dark" ? Sun : Moon;
  const label = theme === "dark" ? "Switch to light mode" : "Switch to dark mode";
  return <button className="icon-button" type="button" title={label} aria-label={label} onClick={toggleTheme}>
    <Icon size={19} />
  </button>;
}
