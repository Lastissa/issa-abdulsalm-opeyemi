const html = document.documentElement

const themeBtn = document.getElementById('theme-change');
const themeImg = themeBtn.getElementsByTagName('img')[0]


const themeKey = 'issa-portfolio-theme-data';

// Set Theme Based on the one already in localstorage
function setLocalThemeData(){
    const current_theme = localStorage.getItem(themeKey);
    console.log(current_theme);
    if (!current_theme){
        updateThemeLocalStorage('light')
        updateThemeImage('light')
        html.setAttribute('data-theme', 'light');
    }
    else{
        updateThemeLocalStorage(current_theme);
        updateThemeImage('light')
        html.setAttribute('data-theme', current_theme);


    }
}

setLocalThemeData()


// Update image based on what current theme is
function updateThemeImage(currentThemeValue){
    if (currentThemeValue === 'light'){
        themeImg.setAttribute('src', 'images/dark-mode.svg');
    }
    else if(currentThemeValue==='dark'){
        themeImg.setAttribute('src', 'images/light-mode.svg');
    }
    else{
        throw new Error('invalid theme color');
    }
}

// Update Localstorage to what the latest value of the theme is
function updateThemeLocalStorage(currentThemeValue){
    if (currentThemeValue === 'light'){
        localStorage.setItem(themeKey, 'light');
    }
    else if(currentThemeValue === 'dark'){
        localStorage.setItem(themeKey, 'dark');
    }
    else{
        throw new Error('invalid theme color')
    }
}

themeBtn.addEventListener('click', ()=>{

    const themeValue = document.documentElement.getAttribute('data-theme');

    // console.log(themeValue);
    if (themeValue === 'light'){
        // Toggle from light to dark mode
        html.setAttribute('data-theme', 'dark');
        updateThemeImage('dark');
        updateThemeLocalStorage('dark')
    }
    else{
        // Toggle from dark mode to light mode
        html.setAttribute('data-theme', 'light');
        updateThemeImage('light');
        updateThemeLocalStorage('light')
    }

})

const mobileNav = document.querySelector('.mobile-drawer-container');
const openMenuBtn = document.getElementById('menu-icon');
openMenuBtn.addEventListener('click', ()=>{
    if (mobileNav){
        mobileNav.style.display = 'flex';
        mobileNav.style.top = 0;
        mobileNav.style.right = 0;
    }
    else{
        console.log('mobileNav is misbehaving')
    }
})

const closeMenuBtn = document.getElementById('close-menu-icon');
closeMenuBtn.addEventListener('click', ()=>{
    if (mobileNav){
        mobileNav.style.display = 'none';

    }
    else{
        console.log('mobileNav is misbehaving')
    }
})