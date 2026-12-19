import { Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand() {
  return <Link className="brand" to="/" aria-label="MediCare home">
    <Stethoscope size={34} aria-hidden="true" />MediCare
  </Link>;
}
