
document.addEventListener("DOMContentLoaded", function () {

    const currentPage = window.location.pathname
        .split("/")
        .pop()
        .toLowerCase();

    const sidebarLinks = document.querySelectorAll(".sidebar a");

    sidebarLinks.forEach(link => {

        const linkPage = link.getAttribute("href")
            ?.split("?")[0]
            .split("#")[0]
            .toLowerCase();

        link.classList.remove("active");

        if (linkPage === currentPage && linkPage !== "#") {
            link.classList.add("active");
        }

    });

});
