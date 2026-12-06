(() => {
  try {
    const theme = localStorage.getItem("paper-study-theme");
    if (theme === "dark" || theme === "light") {
      document.documentElement.dataset.studyTheme = theme;
    }
  } catch {
    // The system preference still applies in private or restricted browsers.
  }
})();
