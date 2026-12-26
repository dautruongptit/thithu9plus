import { useEffect, useState } from "react";
import ComparePage from "./ComparePage";
import UniversityDetailPage from "./UniversityDetailPage";

const isCompare = () => location.hash.split("?")[0] === "#/tra-cuu/so-sanh";

/** The router sends every #/tra-cuu/<x> here: "so-sanh" is the comparison, anything else a school code. */
export default function DetailRoute() {
  const [compare, setCompare] = useState(isCompare);
  useEffect(() => {
    const f = () => setCompare(isCompare());
    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);
  return compare ? <ComparePage /> : <UniversityDetailPage />;
}
