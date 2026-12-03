// Standalone template UI. No account, checkout or WordPress API is connected.
(() => {
  const all = (selector, parent = document) => [...parent.querySelectorAll(selector)];
  document.documentElement.classList.remove("loading-site");

  const categoryPage = document.querySelector("#s338CategoryPage");
  const filterToggle = document.querySelector("#s338FilterToggle");
  const sidebar = document.querySelector("#s338Sidebar");
  function closeFilter() {
    document.body.classList.remove("s338-filter-open");
    filterToggle?.setAttribute("aria-expanded", "false");
  }
  filterToggle?.addEventListener("click", () => {
    if (sidebar && getComputedStyle(sidebar).position === "fixed") {
      document.body.classList.toggle("s338-filter-open");
      filterToggle.setAttribute("aria-expanded", String(document.body.classList.contains("s338-filter-open")));
    } else {
      categoryPage?.classList.toggle("s338-filter-hidden");
      filterToggle.setAttribute("aria-expanded", String(!categoryPage?.classList.contains("s338-filter-hidden")));
    }
  });
  all("#s338FilterClose, #s338FilterOverlay").forEach((button) => button.addEventListener("click", closeFilter));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeFilter();
  });
  document.querySelector("#s338SeoToggle")?.addEventListener("click", (event) => {
    const content = document.querySelector("#s338SeoContent");
    const collapsed = content?.classList.toggle("collapsed");
    event.currentTarget.textContent = collapsed ? "XEM THÊM" : "THU GỌN";
    event.currentTarget.setAttribute("aria-expanded", String(!collapsed));
  });

  all(".slider-wrapper > .slider").forEach((slider) => {
    const slides = [...slider.children].filter((element) => element.classList.contains("section"));
    if (!slides.length) return;
    let active = 0;
    const controls = document.createElement("div");
    controls.className = "template-dots";
    function select(index) {
      active = (index + slides.length) % slides.length;
      slides.forEach((slide, position) => {
        slide.classList.toggle("template-active", position === active);
        slide.setAttribute("aria-hidden", String(position !== active));
      });
      all("button", controls).forEach((button, position) => button.setAttribute("aria-pressed", String(position === active)));
    }
    slides.forEach((_slide, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", `Xem banner ${index + 1}`);
      button.addEventListener("click", () => select(index));
      controls.append(button);
    });
    slider.parentElement.append(controls);
    select(0);
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.setInterval(() => {
        if (!document.hidden && !slider.matches(":hover") && slider.clientWidth) select(active + 1);
      }, 5000);
    }
  });

  const productCards = all(".product-small.box");
  const searchStatus = document.createElement("p");
  searchStatus.className = "template-search-status";
  searchStatus.setAttribute("role", "status");
  searchStatus.hidden = true;
  document.querySelector("#main")?.prepend(searchStatus);
  all("form").filter((form) => form.querySelector('input[name="s"]')).forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const query = form.querySelector('input[name="s"]').value.trim();
      const normalized = query.toLocaleLowerCase("vi");
      let count = 0;
      productCards.forEach((card) => {
        const visible = !normalized || card.textContent.toLocaleLowerCase("vi").includes(normalized);
        const column = card.closest(".col");
        if (column) column.hidden = !visible;
        if (visible) count++;
      });
      searchStatus.hidden = !query;
      searchStatus.textContent = `${count} sản phẩm phù hợp với “${query}”. Xóa từ khóa và tìm lại để xem tất cả.`;
      document.querySelector(".vm-search-panel__close")?.click();
      document.querySelector("[data-vm-close]")?.click();
      if (query) productCards.find((card) => !card.closest(".col")?.hidden)?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });

  all("form.woocommerce-ordering").forEach((form) => {
    const select = form.querySelector("select");
    const columns = all(".products > .col");
    form.addEventListener("submit", (event) => event.preventDefault());
    select?.addEventListener("change", () => {
      const sorted = [...columns];
      if (select.value === "price" || select.value === "price-desc") {
        const price = (column) => Number((column.querySelector(".price-sale, .price .amount")?.textContent || "0").replace(/[^\d]/g, ""));
        sorted.sort((left, right) => (price(left) - price(right)) * (select.value === "price-desc" ? -1 : 1));
      }
      const parent = columns[0]?.parentElement;
      if (parent) sorted.forEach((column) => parent.append(column));
    });
  });

  const dialog = document.createElement("dialog");
  dialog.className = "template-dialog";
  dialog.setAttribute("aria-label", "Xem nhanh sản phẩm");
  const closeForm = document.createElement("form");
  closeForm.method = "dialog";
  const close = document.createElement("button");
  close.type = "submit";
  close.setAttribute("aria-label", "Đóng xem nhanh");
  close.textContent = "×";
  closeForm.append(close);
  dialog.append(closeForm);
  const details = document.createElement("div");
  details.className = "template-dialog-content";
  dialog.append(details);
  document.body.append(dialog);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) {
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    }
  });
  all(".product-small.box a").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      const card = button.closest(".product-small.box");
      if (!card) return;
      details.replaceChildren();
      details.classList.remove("template-dialog-content--text");
      const image = card.querySelector(".box-image img")?.cloneNode(true);
      const info = document.createElement("div");
      const title = document.createElement("h2");
      title.textContent = card.querySelector(".product-title")?.textContent.trim() || "Áo bóng đá";
      const price = document.createElement("p");
      price.textContent = card.querySelector(".price-sale")?.textContent.trim() || "";
      info.append(title, price);
      if (image) details.append(image);
      details.append(info);
      dialog.showModal();
    });
  });

  all("[data-template-preview]").filter((link) => !link.closest(".product-small.box")).forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      details.replaceChildren();
      details.classList.add("template-dialog-content--text");
      const heading = document.createElement("h2");
      heading.textContent = link.textContent.trim() || link.getAttribute("aria-label") || "Thông tin";
      const excerpt = document.createElement("p");
      excerpt.textContent = link.closest(".box")?.querySelector(".box-text")?.textContent.trim() || "Khám phá bộ sưu tập đồng phục và trang phục thể thao.";
      details.append(heading, excerpt);
      dialog.showModal();
    });
  });
})();
