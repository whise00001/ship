// 在 map.js 最前面或最後面加入
document.addEventListener('DOMContentLoaded', () => {
    let lastScrollY = window.scrollY;
    const navbar = document.querySelector('.navbar');

    if (!navbar) return; // 安全檢查

    window.addEventListener('scroll', () => {
        const currentScrollY = window.scrollY;

        // 1. 在最頂端時顯示
        if (currentScrollY <= 0) {
            navbar.classList.remove('nav-hidden');
        } 
        // 2. 向下捲動超過 50px 且比上次深 -> 隱藏
        else if (currentScrollY > lastScrollY && currentScrollY > 50) {
            navbar.classList.add('nav-hidden');
        } 
        // 3. 向上捲動 -> 顯示
        else {
            navbar.classList.remove('nav-hidden');
        }
        lastScrollY = currentScrollY;
    });
});