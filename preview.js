// Screenshot links work as ordinary image links without dialog support.
(() => {
  const viewer = document.createElement("dialog");
  if (!viewer.showModal) return;

  viewer.className = "preview-dialog";
  viewer.setAttribute("aria-label", "Image preview");
  viewer.innerHTML = `
    <div class="preview-toolbar">
      <button type="button" class="preview-zoom">Actual size</button>
      <button type="button" class="preview-close" autofocus>Close ×</button>
    </div>
    <div class="preview-frame" tabindex="0"></div>`;
  document.body.append(viewer);
  const frame = viewer.querySelector(".preview-frame");
  const image = new Image();
  const zoom = viewer.querySelector(".preview-zoom");

  function setZoom(actual) {
    frame.classList.toggle("actual", actual);
    zoom.textContent = actual ? "Fit to screen" : "Actual size";
    frame.scrollTo(0, 0);
  }

  zoom.addEventListener("click", () => setZoom(!frame.classList.contains("actual")));
  viewer.querySelector(".preview-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });

  document.querySelectorAll(".preview-link").forEach((link) => {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button !== 0) return;
      event.preventDefault();
      image.alt = link.querySelector("img").alt;
      image.src = link.href;
      frame.append(image);
      setZoom(false);
      viewer.showModal();
    });
  });
})();
