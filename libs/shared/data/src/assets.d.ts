// Image imports resolve to the URL of the emitted file. Apps get the same
// declaration from "@coffee/rspack-config/client"; libraries can't depend on tooling.
declare module '*.webp' {
  const url: string;
  export default url;
}
