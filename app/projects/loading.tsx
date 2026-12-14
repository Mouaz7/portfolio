// Each page keeps its own loading boundary, as before the skeletons were
// removed: the router can then show the page as soon as its data is in,
// instead of always passing through the root fallback.
export { default } from "@/app/loading";
