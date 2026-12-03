// Read by the Zephyr plugin when the shell is built.
export default {
  // The shell selects remotes through tags (`catalog@main`), but each build must pin
  // the exact version the tag pointed to, not the tag URL: a shell version is a
  // release candidate, and the remotes it was tested with must not move under it.
  dependencyUrlMode: 'version',
};
