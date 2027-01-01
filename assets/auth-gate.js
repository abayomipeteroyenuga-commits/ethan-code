import { createAuthClient } from "https://esm.sh/@neondatabase/auth";

const PUBLIC_PAGE = "home";
const page = document.body.dataset.page || PUBLIC_PAGE;
if (page !== PUBLIC_PAGE) {
  document.documentElement.style.visibility = "hidden";
  const auth = createAuthClient("https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth");
  try {
    const result = await auth.getSession();
    if (result?.error) throw result.error;
    const user = result?.data?.user || result?.data?.session?.user || result?.user;
    if (!user) {
      const next = encodeURIComponent(location.pathname + location.search + location.hash);
      location.replace("index.html?loginRequired=1&next=" + next);
    } else {
      document.documentElement.style.visibility = "";
      document.documentElement.dataset.authenticated = "true";
    }
  } catch (error) {
    console.error("Ethan Code access check failed:", error);
    location.replace("index.html?loginRequired=1");
  }
}
