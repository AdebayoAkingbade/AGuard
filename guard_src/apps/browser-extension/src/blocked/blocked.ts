import { describeLock } from "../storage/commitment-storage";

void describeLock().then((lock) => {
  const msg = document.getElementById("msg");
  if (msg && lock?.state === "ACTIVE") {
    msg.textContent = `This site is blocked until ${new Date(lock.endsAt).toLocaleString()}.`;
  }
});
