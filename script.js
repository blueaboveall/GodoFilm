document.addEventListener('selectstart', (e) => {
  const tag = e.target.tagName;
  const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;
  if (!isEditable) {
    e.preventDefault();
  }
});

document.addEventListener('contextmenu', (e) => {
  const tag = e.target.tagName;
  const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || e.target.isContentEditable;
  if (!isEditable) {
    e.preventDefault();
  }
});






const cameraView = document.getElementById('camera-view');
const recordBtn = document.getElementById('record-btn');
const altitudeText = document.getElementById('altitude-text');
const sliderWrapper = document.getElementById('slider-wrapper');
const cameraPage = document.getElementById('camera-page');
const switchCameraBtn = document.getElementById('switch-camera-btn');
const totalDownloadBtn = document.getElementById('total-download-btn');
const timerBtn = document.getElementById('timer-btn');
const timerMenu = document.getElementById('timer-menu');
const timerIconSvg = document.getElementById('timer-icon-svg');
const timerBtnText = document.getElementById('timer-btn-text');
const timerOptionBtns = document.querySelectorAll('.timer-option-btn');
const timerClearBtn = document.getElementById('timer-clear-btn');
const zoomBtn = document.getElementById('zoom-btn');
const zoomMenu = document.getElementById('zoom-menu');
const zoomBtnText = document.getElementById('zoom-btn-text');
const zoomOptionBtns = document.querySelectorAll('.zoom-option-btn');
const zoom05Btn = document.getElementById('zoom-05-btn');

document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('gesturechange', (e) => e.preventDefault());
document.addEventListener('gestureend', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => {
  if (e.touches.length > 1) {
    e.preventDefault();
  }
}, { passive: false });

const EDGE_SWIPE_THRESHOLD = 24;
let isEdgeSwipeActive = false;

document.addEventListener('touchstart', (e) => {
  const touch = e.touches[0];
  if (!touch) return;
  const x = touch.clientX;
  const screenWidth = window.innerWidth;
  if (x <= EDGE_SWIPE_THRESHOLD || x >= screenWidth - EDGE_SWIPE_THRESHOLD) {
    isEdgeSwipeActive = true;
    e.preventDefault();
  } else {
    isEdgeSwipeActive = false;
  }
}, { passive: false });

document.addEventListener('touchmove', (e) => {
  if (isEdgeSwipeActive) {
    e.preventDefault();
  }
}, { passive: false });

document.addEventListener('touchend', () => {
  isEdgeSwipeActive = false;
});

let mediaRecorder;
let recordingCountdown = null;
let currentSlideIndex = 0;
let totalSlides = 1;
let currentFacingMode = "user";
let db;
let selectedTimerSeconds = 0;
let currentZoomScale = 1.0;
let currentProject = null;
let projects = JSON.parse(localStorage.getItem("climbingProjects") || "[]");

const availableDesigns = {
  "소래산": { "산 정상": "assets/backgrounds/bg-sorae-peak.png" },
  "배봉산": { "크래프트 (영어)": "assets/backgrounds/bg-baebong-craft-english.png" },
  "수락산": { "산 정상": "assets/backgrounds/bg-surak-peak.png" },
  "구름산": { "크래프트 (한글)": "assets/backgrounds/bg-gooreum-craft-korean.png" },
  "미륵산": { "산 정상": "assets/backgrounds/bg-mireuk-peak.png" }
};

const mountainDesignMap = {
  "소래산": ["산 정상"],
  "배봉산": ["크래프트 (영어)"],
  "수락산": ["산 정상"],
  "구름산": ["크래프트 (한글)"],
  "미륵산": ["산 정상"]
};

function normalizeText(text) {
  if (!text) return "";
  return text
    .normalize('NFC')
    .replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
    .replace(/[\u{FE00}-\u{FE0F}]/gu, '')
    .replace(/[\u200B-\u200D]/gu, '')
    .replace(/\(준비 중\)/g, '')
    .replace(/\s+/g, '')
    .trim();
}

function findAvailableDesignUrl(mountainName, designName) {
  const cleanMountain = normalizeText(mountainName);
  const cleanDesign = normalizeText(designName);
  for (const [mKey, designs] of Object.entries(availableDesigns)) {
    if (normalizeText(mKey) === cleanMountain) {
      for (const [dKey, url] of Object.entries(designs)) {
        if (normalizeText(dKey) === cleanDesign) {
          return url;
        }
      }
    }
  }
  return null;
}

function applyCellLayoutStyles(cell) {
  cell.style.display = "flex";
  cell.style.alignItems = "center";
  cell.style.justifyContent = "center";
  cell.style.textAlign = "center";
  cell.style.boxShadow = "none";
  cell.style.webkitBoxShadow = "none";
  cell.style.filter = "none";
}

let isSheetOpen = false;
let isCameraPageOpen = false;
let isHelpGuideOpen = false;
let isMenuPopupOpen = false;
let isEditingTitle = false;
let activeEditingTitleElement = null;

function openSheetWithAnimation() {
  const projectModal = document.getElementById("project-modal");
  const bottomSheetContent = projectModal ? projectModal.querySelector('.bottom-sheet-content') : null;
  const projectNameInput = document.getElementById("project-name-input");

  if (!projectModal || !bottomSheetContent) return;

  projectModal.style.display = 'flex';
  bottomSheetContent.style.transition = 'none';
  bottomSheetContent.style.transform = 'translateY(100%)';
  void projectModal.offsetWidth;

  projectModal.classList.add('show');
  bottomSheetContent.style.transition = 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1)';
  bottomSheetContent.style.transform = 'translateY(0)';




  document.querySelectorAll('.horizontal-cell-group .select-cell').forEach(cell => cell.classList.remove('active'));
  if (projectNameInput) projectNameInput.value = "";
  updateDesignOptions(null);

  if (!isSheetOpen) {
    isSheetOpen = true;
    history.pushState({ bottomSheet: true }, '');
  }
}



function closeSheetWithAnimation(isBackGesture = false) {
  const projectModal = document.getElementById("project-modal");
  const bottomSheetContent = projectModal ? projectModal.querySelector('.bottom-sheet-content') : null;

  if (!projectModal || !bottomSheetContent) return;

  bottomSheetContent.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
  bottomSheetContent.style.transform = 'translateY(100%)';

  setTimeout(() => {
    projectModal.classList.remove('show');
    projectModal.style.display = 'none';
    bottomSheetContent.style.transform = '';
    bottomSheetContent.style.transition = '';
    projectModal.style.backdropFilter = '';
    projectModal.style.webkitBackdropFilter = '';
    projectModal.style.transition = '';





    if (isSheetOpen && !isBackGesture) {
      isSheetOpen = false;
      if (history.state && history.state.bottomSheet) {
        history.back();
      }
    } else {
      isSheetOpen = false;
    }
  }, 300);
}
function goToHomeView(isBackGesture = false) {
  clearInterval(recordingCountdown);
  recordingCountdown = null;
  if (mediaRecorder?.state === "recording") mediaRecorder.stop();
  resetRecordButton();
  if (cameraView && cameraView.srcObject) {
    cameraView.srcObject.getTracks().forEach(track => track.stop());
    cameraView.srcObject = null;
  }
  stopAltitudeWatch();
  const cameraPageView = document.getElementById("camera-page-view");
  const homeView = document.getElementById("home-view");
  const mainContainer = document.getElementById("main-container");

  if (cameraPageView) cameraPageView.style.display = "none";
  if (homeView) homeView.style.display = "flex";
  if (mainContainer) {
    mainContainer.style.backgroundImage = "";
    mainContainer.classList.add("home-mode");
  }
  currentProject = null;
  renderProjects();

  if (isCameraPageOpen && !isBackGesture) {
    isCameraPageOpen = false;
    if (history.state && history.state.cameraPage) {
      history.back();
    }
  } else {
    isCameraPageOpen = false;
  }
}
function closeProjectMenuPopup(isBackGesture = false, skipHistoryBack = false) {
  document.querySelectorAll(".project-menu-popup").forEach(menu => {
    menu.style.display = "none";
  });
  if (isMenuPopupOpen && !isBackGesture && !skipHistoryBack) {
    isMenuPopupOpen = false;
    if (history.state && history.state.menuPopup) {
      history.back();
    }
  } else {
    isMenuPopupOpen = false;
  }
}

window.closeTitleEditOnBack = () => {
  if (activeEditingTitleElement) {
    isEditingTitle = false; 
    const el = activeEditingTitleElement;
    activeEditingTitleElement = null;
    el.blur(); 
  }
};

window.addEventListener('popstate', () => {
  if (isEditingTitle) {
    if (window.closeTitleEditOnBack) window.closeTitleEditOnBack();
    return;
  }
  if (isMenuPopupOpen) {
    closeProjectMenuPopup(true);
    return;
  }

  if (isHelpGuideOpen) {
    if (window.closeHelpGuideOnBack) window.closeHelpGuideOnBack();
    return;
  }
  if (isSheetOpen) {
    closeSheetWithAnimation(true);
    return;
  }
  if (isCameraPageOpen) {
    goToHomeView(true);
  }
});


document.addEventListener("DOMContentLoaded", () => {
  const openModalBtn = document.getElementById("open-modal-btn");
  const closeModalBtn = document.getElementById("close-modal-btn");
  const projectModal = document.getElementById("project-modal");
  const createProjectSubmitBtn = document.getElementById("create-project-submit-btn");
  const projectNameInput = document.getElementById("project-name-input");
  const projectGrid = document.querySelector(".project-grid");
  const mainContainer = document.getElementById("main-container");
  const homeView = document.getElementById("home-view");
  const cameraPageView = document.getElementById("camera-page-view");
  const backToHomeBtn = document.getElementById("back-to-home-btn");

  const bottomSheetContent = projectModal ? projectModal.querySelector('.bottom-sheet-content') : null;

  if (openModalBtn) {
    openModalBtn.addEventListener("click", () => openSheetWithAnimation());
  }
  if (closeModalBtn) {
    closeModalBtn.addEventListener("click", () => closeSheetWithAnimation());
  }
  if (projectModal) {
    projectModal.addEventListener("click", (e) => {
      if (e.target === projectModal) closeSheetWithAnimation();
    });
  }

  if (bottomSheetContent) {
    let startY = 0;
    let dragY = 0;
    let isDragging = false;
    let dragMaxDistance = 300;

    const BASE_BLUR_PX = 4; 
    const MIN_BLUR_PX = 0.5;  
    const helpBtnEl = document.getElementById('help-icon-btn');
    

    const setOverlayBlur = (px) => {
      if (!projectModal) return;
      projectModal.style.backdropFilter = `blur(${px}px)`;
      projectModal.style.webkitBackdropFilter = `blur(${px}px)`;
    };


    const clearOverlayBlurOverride = () => {
      if (!projectModal) return;
      projectModal.style.backdropFilter = '';
      projectModal.style.webkitBackdropFilter = '';
      projectModal.style.transition = '';
    };

    const onDragStart = (clientY, target) => {
      if (target.tagName === 'INPUT' || target.tagName === 'BUTTON' || target.closest('button')) {
        return;
      }
      if (target.closest('.horizontal-cell-group')) {
        return;
      }
      isDragging = true;
      startY = clientY;
      dragY = 0;
      dragMaxDistance = bottomSheetContent.offsetHeight * 0.6; 
      bottomSheetContent.style.transition = 'none';
      if (projectModal) projectModal.style.transition = 'none';
       if (helpBtnEl) helpBtnEl.style.transition = 'none';
    };

    const onDragMove = (clientY) => {
      if (!isDragging) return;
      dragY = clientY - startY;
      if (dragY > 0) {
        bottomSheetContent.style.transform = `translateY(${dragY}px)`;
        const progress = Math.min(dragY / dragMaxDistance, 1);

        const blurPx = BASE_BLUR_PX - (BASE_BLUR_PX - MIN_BLUR_PX) * progress;
        setOverlayBlur(blurPx);


 
      }
    };
    
    

    const onDragEnd = () => {
      if (!isDragging) return;
      isDragging = false;
      if (dragY > 90) {
        closeSheetWithAnimation();
      } else {
        bottomSheetContent.style.transition = 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)';
        bottomSheetContent.style.transform = 'translateY(0px)';
        if (projectModal) {
          projectModal.style.transition = 'backdrop-filter 0.25s ease, -webkit-backdrop-filter 0.25s ease';
          setOverlayBlur(BASE_BLUR_PX);
        }





      }
      dragY = 0;
    };
     

    bottomSheetContent.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) onDragStart(e.touches[0].clientY, e.target);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (isDragging && e.touches.length > 0) onDragMove(e.touches[0].clientY);
    }, { passive: true });

    window.addEventListener('touchend', onDragEnd);

    bottomSheetContent.addEventListener('mousedown', (e) => {
      onDragStart(e.clientY, e.target);
    });

    window.addEventListener('mousemove', (e) => {
      if (isDragging) onDragMove(e.clientY);
    });

    window.addEventListener('mouseup', onDragEnd);
  }

  const allSelectCells = document.querySelectorAll('.select-cell');
  allSelectCells.forEach(cell => {
    applyCellLayoutStyles(cell);
    const rawName = cell.textContent;
    const cleanBaseName = rawName
      .replace(/[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]/gu, '')
      .replace(/[\u{FE00}-\u{FE0F}]/gu, '')
      .replace(/\(준비 중\)/g, '')
      .replace(/\s+/g, '')
      .trim();
    cell.setAttribute('data-base-name', cleanBaseName);
    cell.textContent = cleanBaseName;
  });

  const cellGroups = document.querySelectorAll('.horizontal-cell-group');
  cellGroups.forEach((group, groupIndex) => {
    group.addEventListener('click', (e) => {
      const targetCell = e.target.closest('.select-cell');
      if (!targetCell || targetCell.classList.contains('disabled')) return;
      group.querySelectorAll('.select-cell').forEach(cell => {
        cell.classList.remove('active');
        applyCellLayoutStyles(cell);
      });
      targetCell.classList.add('active');
      applyCellLayoutStyles(targetCell);
      if (groupIndex === 0) {
        const selectedMountain = targetCell.getAttribute('data-base-name') || targetCell.textContent;
        updateDesignOptions(selectedMountain);
      }
    });
  });

  if (backToHomeBtn) {
    backToHomeBtn.addEventListener("click", () => goToHomeView(false));
  }

  
  document.addEventListener("click", () => {
    if (isMenuPopupOpen) {
      closeProjectMenuPopup();
    }
  });

  if (createProjectSubmitBtn) {
    createProjectSubmitBtn.addEventListener("click", () => {
      const name = projectNameInput ? projectNameInput.value.trim() : "";
      const cellGroups = document.querySelectorAll('.horizontal-cell-group');
      let mountain = "";
      let design = "";
      if (cellGroups.length >= 2) {
        const activeMountain = cellGroups[0].querySelector('.select-cell.active');
        if (activeMountain) {
          mountain = activeMountain.getAttribute('data-base-name') || activeMountain.textContent.trim();
        }
        const activeDesign = cellGroups[1].querySelector('.select-cell.active');
        if (activeDesign) {
          design = activeDesign.getAttribute('data-base-name') || activeDesign.textContent.trim();
        }
      }
      if (!name) { alert("프로젝트 이름을 입력해주세요!"); return; }
      if (!mountain) { alert("등산하실 산을 선택해주세요!"); return; }
      if (!design) { alert("배경 디자인을 선택해주세요!"); return; }

      const today = new Date();
      const formattedDate = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
      const newProject = {
        id: Date.now().toString(),
        name: name,
        mountain: mountain,
        design: design,
        date: formattedDate
      };
      projects.push(newProject);
      localStorage.setItem("climbingProjects", JSON.stringify(projects));

      if (projectNameInput) projectNameInput.value = "";
      document.querySelectorAll('.select-cell.active').forEach(cell => cell.classList.remove('active'));

      closeSheetWithAnimation();
      renderProjects();
    });
  }

  renderProjects();
});

function updateDesignOptions(selectedMountain) {
  const cellGroups = document.querySelectorAll('.horizontal-cell-group');
  if (cellGroups.length < 2) return;
  const designGroup = cellGroups[1];
  const designCells = designGroup.querySelectorAll('.select-cell');
  const cleanSelectedMountain = selectedMountain ? normalizeText(selectedMountain) : null;
  let allowedDesigns = [];

  if (cleanSelectedMountain) {
    for (const [mName, designs] of Object.entries(mountainDesignMap)) {
      if (normalizeText(mName) === cleanSelectedMountain) {
        allowedDesigns = designs.map(d => normalizeText(d));
        break;
      }
    }
  }

  designCells.forEach(cell => {
    applyCellLayoutStyles(cell);
    const baseName = cell.getAttribute('data-base-name') || normalizeText(cell.textContent);
    const cleanCellName = normalizeText(baseName);
    if (!selectedMountain) {
      cell.textContent = baseName;
      cell.classList.remove('disabled');
      cell.style.opacity = '1';
      cell.style.pointerEvents = 'auto';
    } else {
      if (allowedDesigns.includes(cleanCellName)) {
        cell.textContent = baseName;
        cell.classList.remove('disabled');
        cell.style.opacity = '1';
        cell.style.pointerEvents = 'auto';
      } else {
        cell.textContent = `${baseName} (준비 중)`;
        cell.classList.add('disabled');
        cell.classList.remove('active');
        cell.style.opacity = '0.35';
        cell.style.pointerEvents = 'none';
      }
    }
  });
}

let isRenderingProjects = false; 

function renderProjects() {
  if (isRenderingProjects) return; 
  isRenderingProjects = true;

  const projectGrid = document.querySelector(".project-grid");
  if (!projectGrid) { isRenderingProjects = false; return; }
  projectGrid.innerHTML = "";
  const emptyState = document.getElementById("empty-state");
  if (emptyState) {
    emptyState.style.display = projects.length === 0 ? "flex" : "none";
  }

  if (!db) {
    renderCards([]);
    isRenderingProjects = false;
    return;
  }

  const transaction = db.transaction(["videos"], "readonly");
  const store = transaction.objectStore("videos");
  const request = store.getAll();
  request.onsuccess = function (e) {
    const allVideos = e.target.result || [];
    renderCards(allVideos);
    isRenderingProjects = false;
  };
  request.onerror = function () {
    isRenderingProjects = false;
  };




  function renderCards(allVideos) {
    const latestProjects = [...projects].reverse();
    latestProjects.forEach((proj, index) => {
      const originalIndex = projects.length - 1 - index;
      const card = document.createElement("div");
      card.className = "project-card";
      const pictureBox = document.createElement("div");
      pictureBox.className = "mountain-pic-box";
      const projectVideos = allVideos.filter(item => item.projectid === proj.id);

      if (projectVideos.length > 0) {
  const firstVideo = projectVideos[0];
  const safeBlob = new Blob([firstVideo.videoBlob], { type: firstVideo.videoBlob.type || 'video/mp4' });
  const videoURL = URL.createObjectURL(safeBlob);
  const videoThumbnail = document.createElement("video");
  videoThumbnail.src = videoURL;
  videoThumbnail.preload = "metadata";
  videoThumbnail.muted = true;
  videoThumbnail.playsInline = true;
  videoThumbnail.style.width = "100%";
  videoThumbnail.style.height = "100%";
  videoThumbnail.style.objectFit = "cover";
  videoThumbnail.currentTime = 0.1;
  if ((firstVideo.facingMode || "user") === "user") {
    videoThumbnail.style.transform = "scaleX(-1)";
  }
  pictureBox.appendChild(videoThumbnail);
} else {
  const mountainTag = document.createElement("div");
  mountainTag.className = "mountain-tag";
  mountainTag.innerText = proj.mountain;
  pictureBox.appendChild(mountainTag);
}

      const info = document.createElement("div");
      info.className = "project-info";

      const titleDiv = document.createElement("div");
      titleDiv.className = "project-title";
      titleDiv.textContent = proj.name;

      const dateDiv = document.createElement("div");
      dateDiv.className = "project-date";
      dateDiv.textContent = proj.date;

      info.appendChild(titleDiv);
      info.appendChild(dateDiv);

            const titleElement = info.querySelector('.project-title');
      function startEditing(replaceHistory = false) {
  titleElement.contentEditable = "true";
  titleElement.focus();
  const range = document.createRange();
  const sel = window.getSelection();
  range.selectNodeContents(titleElement);
  range.collapse(false);
  sel.removeAllRanges();
  sel.addRange(range);

  if (!isEditingTitle) {
    isEditingTitle = true;
    activeEditingTitleElement = titleElement;
    if (replaceHistory) {
      history.replaceState({ titleEdit: true }, '');
    } else {
      history.pushState({ titleEdit: true }, '');
    }
  }
}
      function saveEditing() {
        const wasEditing = isEditingTitle;
        titleElement.contentEditable = "false";
        const newName = titleElement.innerText.trim();
        if (newName && newName !== proj.name) {
          projects[originalIndex].name = newName;
          localStorage.setItem("climbingProjects", JSON.stringify(projects));
        } else {
          titleElement.innerText = proj.name;
        }

        if (wasEditing) {
          isEditingTitle = false;
          activeEditingTitleElement = null;
          if (history.state && history.state.titleEdit) {
            history.back();
          }
        }
      }


      titleElement.addEventListener("click", (e) => {
        e.stopPropagation();
        startEditing();
      });
      titleElement.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          titleElement.blur();
        }
      });
      titleElement.addEventListener("blur", saveEditing);

      const menuTrigger = document.createElement("div");
      menuTrigger.className = "menu-trigger";
      menuTrigger.innerHTML = '&#8942;';
      const popup = document.createElement("div");
      popup.className = "project-menu-popup";
      const renameItem = document.createElement("div");
      renameItem.className = "menu-item";
      renameItem.innerHTML = '<span class="menu-text">이름 변경하기</span>';
      const deleteItem = document.createElement("div");
      deleteItem.className = "menu-item";
      deleteItem.innerHTML = '<span class="menu-text">삭제하기</span>';
      popup.appendChild(renameItem);
      popup.appendChild(deleteItem);

            menuTrigger.addEventListener("click", (e) => {
        e.stopPropagation();
        const isCurrentlyOpen = popup.style.display === "block";
        document.querySelectorAll(".project-menu-popup").forEach(menu => {
          if (menu !== popup) menu.style.display = "none";
        });
        if (isCurrentlyOpen) {
          popup.style.display = "none";
          if (isMenuPopupOpen) {
            isMenuPopupOpen = false;
            if (history.state && history.state.menuPopup) {
              history.back();
            }
          }
        } else {
          popup.style.display = "block";
          if (!isMenuPopupOpen) {
            isMenuPopupOpen = true;
            history.pushState({ menuPopup: true }, '');
          }
        }
      });


            renameItem.addEventListener("click", (e) => {
  e.stopPropagation();
  closeProjectMenuPopup(false, true); 
  startEditing(true);                 
});


            deleteItem.addEventListener("click", async (e) => {
        e.stopPropagation();
        closeProjectMenuPopup();
        if (confirm("프로젝트를 삭제하시겠습니까? \n관련 영상도 모두 완전히 삭제됩니다.")) {

          const targetProjectId = projects[originalIndex].id;
          projects.splice(originalIndex, 1);
          localStorage.setItem("climbingProjects", JSON.stringify(projects));
          await deleteProjectVideos(targetProjectId);
          renderProjects();
        }
      });

      card.addEventListener("click", (e) => {
        if (e.target.closest(".menu-trigger")) return;
        if (e.target.closest(".project-menu-popup")) return;
        if (e.target.closest(".project-title")) return;
        currentProject = proj;
        loadSavedVideos(currentProject.id).catch((error) => {
          console.error("저장된 영상 불러오기 실패:", error);
          if (currentProject === proj) alert("저장된 영상을 불러오지 못했습니다.");
        });
        const bgImageUrl = findAvailableDesignUrl(proj.mountain, proj.design);
        const homeView = document.getElementById("home-view");
        const cameraPageView = document.getElementById("camera-page-view");
        const mainContainer = document.getElementById("main-container");
        if (homeView) homeView.style.display = "none";
        if (cameraPageView) cameraPageView.style.display = "flex";
        if (mainContainer) {
          mainContainer.classList.remove("home-mode");
          mainContainer.style.backgroundImage = bgImageUrl ? `url('${bgImageUrl}')` : '';
        }
        startCamera();
        getRealAltitude();

        if (!isCameraPageOpen) {
          isCameraPageOpen = true;
          history.pushState({ cameraPage: true }, '');
        }
      });

      card.appendChild(menuTrigger);
      card.appendChild(popup);
      card.appendChild(pictureBox);
      card.appendChild(info);
      projectGrid.appendChild(card);
    });
  }
}
window.refreshProjectGrid = renderProjects;

function getSupportedMimeType() {
  const types = ['video/mp4', 'video/webm; codecs=vp9', 'video/webm'];
  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "";
}

function initDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("HikeCameraDB", 2);
    request.onupgradeneeded = function (e) {
      const database = e.target.result;
      if (!database.objectStoreNames.contains("videos")) {
        database.createObjectStore("videos", { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = function (e) { db = e.target.result; resolve(); };
    request.onerror = function (e) { console.error("DB 에러", e); reject(); };
    request.onblocked = () => reject(new Error("Video database upgrade blocked"));
  });
}

function startCameraClock() {
  let cameraTimeText = document.getElementById('camera-time-text');
  if (!cameraTimeText) {
    cameraTimeText = document.createElement('div');
    cameraTimeText.id = 'camera-time-text';
    cameraTimeText.style.position = 'absolute';
    cameraTimeText.style.top = '14px';
    cameraTimeText.style.left = '14px';
    cameraTimeText.style.color = 'white';
    cameraTimeText.style.fontSize = '15px';
    cameraTimeText.style.fontWeight = '600';
    cameraTimeText.style.zIndex = '12';
    if (cameraPage) {
      cameraPage.style.position = 'relative';
      cameraPage.appendChild(cameraTimeText);
    }
  }
  function updateClock() {
    const now = new Date();
    if (cameraTimeText) {
      cameraTimeText.innerText = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    }
  }
  updateClock();
  setInterval(updateClock, 1000);
}

async function startCamera() {
  if (!cameraView) return;
  if (cameraView.srcObject) {
    cameraView.srcObject.getTracks().forEach(track => track.stop());
    cameraView.srcObject = null;
  }
  if (currentFacingMode === "user") {
    if (zoom05Btn) zoom05Btn.classList.add('hide-option');
    if (currentZoomScale === 0.5) currentZoomScale = 1.0;
    if (zoomBtnText) zoomBtnText.innerText = '1x';
  } else {
    if (zoom05Btn) zoom05Btn.classList.remove('hide-option');
  }

  try {
    const constraints = {
      audio: true,
      video: {
        facingMode: currentFacingMode === "user" ? "user" : "environment",
        width: { ideal: 1280 },
        height: { ideal: 720 }
      }
    };

    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    cameraView.srcObject = stream;
    cameraView.muted = true;
    await cameraView.play();
    applyHardwareZoom(stream, currentZoomScale);
    updateCameraTransformStyle();
    if (recordBtn) recordBtn.style.zIndex = '30';
    if (switchCameraBtn) switchCameraBtn.style.zIndex = '30';
  } catch (error) {
    console.error("카메라 작동 에러:", error);
    if (currentFacingMode === "environment") {
      currentFacingMode = "user";
      alert("후면 카메라 진입 제한으로 전면으로 우회 구동합니다.");
      startCamera();
    }
  }
}

function applyHardwareZoom(stream, zoomValue) {
  const videoTrack = stream.getVideoTracks()[0];
  if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
    const capabilities = videoTrack.getCapabilities();
    if (capabilities.zoom) {
      const targetZoom = Math.max(capabilities.zoom.min, Math.min(capabilities.zoom.max, zoomValue));
      videoTrack.applyConstraints({ advanced: [{ zoom: targetZoom }] }).catch(err => console.log(err));
    }
  }
}

function updateCameraTransformStyle() {
  if (!cameraView) return;
  let baseScaleX = (currentFacingMode === "user") ? -1 : 1;
  let visualScale = currentZoomScale < 1.0 ? 1.0 : currentZoomScale;
  cameraView.style.transform = `scale(${baseScaleX * visualScale}, ${visualScale})`;
}

function saveVideoToDB(blob, altitude, recordTime, projectid, facingMode) {
  return new Promise((resolve, reject) => {
    if (!db) { reject(new Error("Video database unavailable")); return; }
    const transaction = db.transaction(["videos"], "readwrite");
    const store = transaction.objectStore("videos");
    const request = store.add({
      videoBlob: blob,
      altitudeText: altitude,
      recordTime: recordTime,
      projectid: projectid,
      facingMode: facingMode || "user"
    });
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

function deleteVideoFromDB(id) {
  return new Promise((resolve) => {
    const transaction = db.transaction(["videos"], "readwrite");
    const store = transaction.objectStore("videos");
    const request = store.delete(id);
    request.onsuccess = () => resolve();
  });
}

function deleteProjectVideos(projectid) {
  return new Promise((resolve) => {
    if (!db) { resolve(); return; }
    const transaction = db.transaction(["videos"], "readwrite");
    const store = transaction.objectStore("videos");
    const request = store.openCursor();
    request.onsuccess = function (e) {
      const cursor = e.target.result;
      if (cursor) {
        if (cursor.value.projectid === projectid) cursor.delete();
        cursor.continue();
      } else {
        resolve();
      }
    };
  });
}

function loadSavedVideos(projectid) {
  if (sliderWrapper) {
    const savedSlides = sliderWrapper.querySelectorAll(':scope > .slide-page:not(#camera-page)');
    savedSlides.forEach(slide => slide.remove());
  }
  totalSlides = 1;
  currentSlideIndex = 0;
  if (sliderWrapper) sliderWrapper.style.transform = 'translateX(0px)';

  return new Promise((resolve, reject) => {
    if (!db) { resolve(); return; }
    const transaction = db.transaction(["videos"], "readonly");
    const store = transaction.objectStore("videos");
    const request = store.getAll();
    request.onerror = () => reject(request.error);
    request.onsuccess = function (e) {
      if ((currentProject?.id ?? "") !== projectid) {
        resolve();
        return;
      }
      const allVideos = e.target.result || [];
      const filteredVideos = allVideos.filter(item => item.projectid === projectid);
      filteredVideos.forEach(item => {
        addVideoSlideToUI(item.videoBlob, item.altitudeText, item.id, item.recordTime, false, item.facingMode || "user");
      });
      currentSlideIndex = totalSlides - 1;
      updateSliderPosition();
      resolve();
    };
  });
}

function addVideoSlideToUI(blob, altitude, id, recordTime, autoMove = true, facingMode = "user") {
  if (!sliderWrapper || !cameraPage) return;
  const safeBlob = new Blob([blob], { type: blob.type || 'video/mp4' });
  const videoURL = URL.createObjectURL(safeBlob);
  const newSlide = document.createElement('div');
  newSlide.className = 'slide-page';
  newSlide.style.position = 'relative';

  const newVideo = document.createElement('video');
  newVideo.src = videoURL;
  newVideo.className = 'saved-video';
  newVideo.playsInline = true;
  newVideo.setAttribute('playsinline', '');
  newVideo.loop = true;
  if (facingMode === "user") {
    newVideo.style.transform = 'scaleX(-1)';
  }
  newVideo.addEventListener('click', (e) => {
    e.stopPropagation();
    if (newVideo.paused) {
      newVideo.play().catch(err => console.log(err));
    } else {
      newVideo.pause();
    }
  });

  const newOverlay = document.createElement('div');
  newOverlay.className = 'altitude-overlay';
  newOverlay.innerHTML = `<span>${altitude}</span>`;
  newOverlay.style.pointerEvents = 'none';

  const timeOverlay = document.createElement('div');
  timeOverlay.className = 'time-overlay';
  timeOverlay.style.position = 'absolute';
  timeOverlay.style.top = '14px';
  timeOverlay.style.left = '14px';
  timeOverlay.style.color = 'white';
  timeOverlay.style.fontSize = '15px';
  timeOverlay.style.fontWeight = '600';
  timeOverlay.style.zIndex = '10';
  timeOverlay.style.pointerEvents = 'none';
  timeOverlay.innerHTML = `<span>${recordTime || '00:00'}</span>`;

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'delete-btn';
  deleteBtn.setAttribute('aria-label', '영상 삭제');
  deleteBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>';
  deleteBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    e.preventDefault();
    newVideo.pause();
    if (confirm("이 영상을 삭제하시겠습니까?")) {
      await deleteVideoFromDB(id);
      newSlide.remove();
      totalSlides--;
      if (currentSlideIndex >= totalSlides) currentSlideIndex = totalSlides - 1;
      updateSliderPosition();
    } else {
      newVideo.play().catch(err => console.log(err));
    }
  });

  newSlide.appendChild(newVideo);
  newSlide.appendChild(newOverlay);
  newSlide.appendChild(timeOverlay);
  newSlide.appendChild(deleteBtn);

  sliderWrapper.style.transition = 'none';
  sliderWrapper.insertBefore(newSlide, cameraPage);
  totalSlides++;
  if (autoMove) currentSlideIndex++;
  updateSliderPosition();
  sliderWrapper.offsetHeight;
  sliderWrapper.style.transition = 'transform 0.3s ease-out';
}

let gpsWatchId = null;
let lastAltitudeFetchTime = 0;
const ALTITUDE_FETCH_INTERVAL = 15000; // 15초에 한 번만 API 재조회 (배터리/API 절약)

function getRealAltitude() {
  if (!altitudeText) return;
  if (gpsWatchId !== null) navigator.geolocation.clearWatch(gpsWatchId);
  lastAltitudeFetchTime = 0;

  gpsWatchId = navigator.geolocation.watchPosition(async function (position) {
    const now = Date.now();
    if (now - lastAltitudeFetchTime < ALTITUDE_FETCH_INTERVAL) return;
    lastAltitudeFetchTime = now;
    try {
      const response = await fetch(`https://api.open-meteo.com/v1/elevation?latitude=${position.coords.latitude}&longitude=${position.coords.longitude}`);
      const data = await response.json();
      altitudeText.innerText = "⛰️해발 " + Math.round(data.elevation[0]) + "m";
    } catch (error) {
      altitudeText.innerText = "고도 로딩 실패";
    }
  }, function () {
    altitudeText.innerText = "GPS 연결 실패";
  }, {
    enableHighAccuracy: true,
    maximumAge: 10000,
    timeout: 15000
  });
}

function stopAltitudeWatch() {
  if (gpsWatchId !== null) {
    navigator.geolocation.clearWatch(gpsWatchId);
    gpsWatchId = null;
  }
}

function resetRecordButton() {
  if (!recordBtn) return;
  recordBtn.innerText = "REC";
  recordBtn.style.backgroundColor = "red";
  recordBtn.style.borderColor = "white";
}

function executionRecord() {
  resetRecordButton();
  if (!cameraView?.srcObject || !recordBtn || !currentProject || !db) return;
  const stream = cameraView.srcObject;
  const projectId = currentProject.id;
  const facingMode = currentFacingMode;
  const mimeType = getSupportedMimeType();
  const options = mimeType ? { mimeType } : {};
  let recorder;
  try {
    recorder = new MediaRecorder(stream, options);
    recorder.start(200);
  } catch (error) {
    console.error("녹화 시작 실패:", error);
    alert("녹화를 시작하지 못했습니다. 카메라를 확인하고 다시 시도해 주세요.");
    return;
  }
  mediaRecorder = recorder;
  const recordedChunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) recordedChunks.push(e.data);
  };
  recorder.onstop = async () => {
    if (mediaRecorder === recorder) resetRecordButton();
    if (!recordedChunks.length) return;
    const recordedBlob = new Blob(recordedChunks, {
      type: recorder.mimeType || 'video/mp4'
    });
    const currentAltitude = altitudeText ? altitudeText.innerText : "⛰️해발 0m";
    const now = new Date();
    const recordTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    try {
      const savedId = await saveVideoToDB(recordedBlob, currentAltitude, recordTime, projectId, facingMode);
      if (currentProject?.id === projectId) {
        addVideoSlideToUI(recordedBlob, currentAltitude, savedId, recordTime, true, facingMode);
      } else if (!currentProject) {
        renderProjects();
      }
    } catch (error) {
      console.error("영상 저장 실패:", error);
      alert("영상을 저장하지 못했습니다.");
    }
  };
  recordBtn.innerText = "녹화중";
  recordBtn.style.backgroundColor = "gray";
  recordBtn.style.borderColor = "gray";
  setTimeout(() => {
    if (recorder.state === "recording") recorder.stop();
  }, 3000);
}

if (recordBtn) {
  recordBtn.addEventListener('click', () => {
    if (!db || !currentProject || !cameraView?.srcObject ||
        mediaRecorder?.state === "recording" || recordingCountdown !== null) return;
    if (selectedTimerSeconds > 0) {
      let timeLeft = selectedTimerSeconds;
      recordBtn.innerText = `${timeLeft}초`;
      recordBtn.style.backgroundColor = "orange";
      recordingCountdown = setInterval(() => {
        timeLeft--;
        if (timeLeft <= 0) {
          clearInterval(recordingCountdown);
          recordingCountdown = null;
          executionRecord();
        } else {
          recordBtn.innerText = `${timeLeft}초`;
        }
      }, 1000);
    } else {
      document.activeElement && document.activeElement.blur();
      executionRecord();
    }
  });
}

if (switchCameraBtn) {
  switchCameraBtn.addEventListener('click', async () => {
    currentFacingMode = (currentFacingMode === "user") ? "environment" : "user";
    await startCamera();
  });
}

if (timerBtn) {
  timerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (zoomMenu) zoomMenu.classList.remove('open');
    if (timerMenu) {
      if (selectedTimerSeconds > 0) {
        if (timerClearBtn) {
          timerClearBtn.classList.remove('hide-option');
          timerClearBtn.style.display = 'inline-block';
        }
      } else {
        if (timerClearBtn) {
          timerClearBtn.classList.add('hide-option');
          timerClearBtn.style.display = 'none';
        }
      }
      timerMenu.classList.toggle('open');
    }
  });
}

if (timerClearBtn) {
  timerClearBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    selectedTimerSeconds = 0;
    if (timerIconSvg) timerIconSvg.style.display = 'block';
    if (timerBtnText) timerBtnText.style.display = 'none';
    if (timerClearBtn) timerClearBtn.style.display = 'none';
    if (timerMenu) timerMenu.classList.remove('open');
  });
}

if (zoomBtn) {
  zoomBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (timerMenu) timerMenu.classList.remove('open');
    if (zoomMenu) zoomMenu.classList.toggle('open');
  });
}

timerOptionBtns.forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const secs = parseInt(btn.getAttribute('data-secs'));
    selectedTimerSeconds = secs;
    if (secs === 0) {
      if (timerIconSvg) timerIconSvg.style.display = 'block';
      if (timerBtnText) timerBtnText.style.display = 'none';
      if (timerClearBtn) timerClearBtn.style.display = 'none';
    } else {
      if (timerIconSvg) timerIconSvg.style.display = 'none';
      if (timerBtnText) {
        timerBtnText.innerText = `${secs}s`;
        timerBtnText.style.display = 'block';
      }
      if (timerClearBtn) timerClearBtn.style.display = 'block';
    }
    if (timerMenu) timerMenu.classList.remove('open');
  });
});

zoomOptionBtns.forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const zoomVal = parseFloat(btn.getAttribute('data-zoom'));
    currentZoomScale = zoomVal;
    if (zoomBtnText) zoomBtnText.innerText = `${zoomVal}x`;
    if (cameraView && cameraView.srcObject) {
      applyHardwareZoom(cameraView.srcObject, currentZoomScale);
      updateCameraTransformStyle();
    }
    if (zoomMenu) zoomMenu.classList.remove('open');
  });
});

let touchStartX = 0, touchEndX = 0, touchStartY = 0, touchEndY = 0;
document.addEventListener('touchstart', e => {
  touchStartX = e.changedTouches[0].screenX;
  touchStartY = e.changedTouches[0].screenY;
});
let lastTouchEnd = 0;
document.addEventListener('touchend', e => {
  touchEndX = e.changedTouches[0].screenX;
  touchEndY = e.changedTouches[0].screenY;
  handleSwipe();

  const now = Date.now();
  if (now - lastTouchEnd <= 300) {
    e.preventDefault();
  }
  lastTouchEnd = now;
});
document.addEventListener('mousedown', e => {
  touchStartX = e.screenX;
  touchStartY = e.screenY;
});
document.addEventListener('mouseup', e => {
  touchEndX = e.screenX;
  touchEndY = e.screenY;
  handleSwipe();
});

function handleSwipe() {
  const swipeDistanceX = touchStartX - touchEndX;
  const swipeDistanceY = touchStartY - touchEndY;
  if (Math.abs(swipeDistanceX) < 40 || Math.abs(swipeDistanceY) > 60) return;
  if (swipeDistanceX < -50 && currentSlideIndex > 0) {
    currentSlideIndex--;
    updateSliderPosition();
  }
  if (swipeDistanceX > 50 && currentSlideIndex < totalSlides - 1) {
    currentSlideIndex++;
    updateSliderPosition();
  }
}

function updateSliderPosition() {
  if (!sliderWrapper) return;
  sliderWrapper.style.transform = `translateX(-${currentSlideIndex * 100}%)`;
  Array.from(sliderWrapper.children).forEach((slide, i) => {
    const video = slide.querySelector('.saved-video');
    if (video) {
      if (i === currentSlideIndex) {
        video.currentTime = 0;
        video.muted = false;
        video.play().catch(err => {
          video.muted = true;
          video.play().catch(e => console.log(e));
        });
      } else {
        video.pause();
        video.muted = true;
      }
    }
  });
}

function showFinishedFilm(dialog, status, file) {
  const frame = dialog.querySelector('.film-frame');
  const actions = dialog.querySelector('.film-actions');
  const save = dialog.querySelector('#film-save');
  const share = dialog.querySelector('#film-share');
  const close = dialog.querySelector('#film-close');
  const url = URL.createObjectURL(file);
  const preview = document.createElement('video');
  preview.muted = true;
  preview.playsInline = true;
  preview.loop = true;
  preview.src = url;
  preview.setAttribute('aria-label', '완성된 고도필름');
  // Retain the previous image while the decoder seeks back to the start.
  const surface = document.createElement('canvas');
  surface.width = 630;
  surface.height = 1281;
  const context = surface.getContext('2d');
  context.drawImage(frame.querySelector('canvas'), 0, 0, surface.width, surface.height);
  frame.replaceChildren(preview, surface);
  let callback;
  function paint() {
    if (!surface.isConnected) return;
    if (!preview.seeking && preview.readyState >= 2) {
      context.drawImage(preview, 0, 0, surface.width, surface.height);
    }
    callback = preview.requestVideoFrameCallback(paint);
  }
  if (preview.requestVideoFrameCallback) paint();
  else surface.remove();
  status.textContent = '오늘의 고도필름이 완성됐어요!';
  actions.hidden = close.hidden = false;
  preview.play().catch(() => {
    surface.remove();
    preview.controls = true;
  });

  save.href = url;
  save.download = file.name;
  share.onclick = async () => {
    const data = { files: [file] };
    try {
      if (!navigator.share || !navigator.canShare?.(data)) {
        alert('이 브라우저에서는 영상 공유를 지원하지 않아요. 영상을 저장한 후 공유해 주세요.');
        return;
      }
      await navigator.share(data);
    } catch (error) {
      if (error.name !== 'AbortError') alert('공유할 수 없어요. 영상을 저장한 후 공유해 주세요.');
    }
  };
  close.onclick = () => dialog.close();
  dialog.oncancel = null;
  dialog.onclose = () => {
    if (callback !== undefined) preview.cancelVideoFrameCallback(callback);
    preview.pause();
    preview.removeAttribute('src');
    preview.load();
    frame.replaceChildren();
    URL.revokeObjectURL(url);
    save.removeAttribute('href');
    share.onclick = close.onclick = dialog.onclose = null;
    actions.hidden = close.hidden = true;
    totalDownloadBtn.focus();
  };

}

async function generateTotalLogVideo() {
  if (!totalDownloadBtn) return;
  const transaction = db.transaction(["videos"], "readonly");
  const store = transaction.objectStore("videos");
  const request = store.getAll();
  request.onsuccess = async function (e) {
    let items = e.target.result || [];
    if (currentProject) {
      items = items.filter(item => item.projectid === currentProject.id);
    }
    if (!items || items.length === 0) {
      alert("아직 저장된 고도필름이 없습니다. \n먼저 영상을 촬영해 주세요!");
      return;
    }

    const originalBtnText = totalDownloadBtn.innerHTML;
    totalDownloadBtn.innerText = "🎞️ 고도필름 제작 시작...";
    totalDownloadBtn.disabled = true;

    const renderOverlay = document.getElementById('render-blur-overlay');
    const renderStatus = document.getElementById('film-status');
    renderStatus.textContent = '🎞️ 고도필름 제작 중... (0%)';
    renderOverlay.oncancel = event => event.preventDefault();

    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1290;
      canvas.height = 2622;
      const ctx = canvas.getContext('2d');
      renderOverlay.querySelector('.film-frame').replaceChildren(canvas);
      renderOverlay.showModal();

      const canvasStream = canvas.captureStream(30);
      const mimeType = getSupportedMimeType();
      const options = mimeType ? { mimeType } : {};
      const canvasRecorder = new MediaRecorder(canvasStream, options);
      const chunks = [];

      canvasRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };

      canvasRecorder.onstop = () => {
        canvasStream.getTracks().forEach(track => track.stop());
        const type = (canvasRecorder.mimeType || chunks[0]?.type || 'video/mp4').split(';')[0];
        const extension = type === 'video/webm' ? 'webm' : 'mp4';
        const now = new Date();
        const name = `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일의 고도필름.${extension}`;
        if (chunks.length) {
          showFinishedFilm(renderOverlay, renderStatus, new File(chunks, name, { type }));
        } else {
          renderOverlay.close();
          alert('영상 제작에 실패했어요. 다시 시도해 주세요.');
        }
        totalDownloadBtn.innerHTML = originalBtnText;
        totalDownloadBtn.disabled = false;
      };


      const bgImg = new Image();
      const logBgUrl = findAvailableDesignUrl(currentProject?.mountain, currentProject?.design);
      if (logBgUrl) {
        await new Promise((resolve) => {
          bgImg.onload = resolve;
          bgImg.onerror = resolve;
          bgImg.src = logBgUrl;
        });
      }

      let bgSx = 0, bgSy = 0, bgSw = bgImg.naturalWidth, bgSh = bgImg.naturalHeight;
      if (bgImg.complete && bgImg.naturalWidth !== 0) {
        const canvasRatio = canvas.width / canvas.height;
        const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
        if (imgRatio > canvasRatio) {
          bgSw = bgImg.naturalHeight * canvasRatio;
          bgSx = (bgImg.naturalWidth - bgSw) / 2;
        } else {
          bgSh = bgImg.naturalWidth / canvasRatio;
          bgSy = (bgImg.naturalHeight - bgSh) / 2;
        }
      }
      
      function createHiddenVideo() {
        const v = document.createElement('video');
        v.muted = true;
        v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.setAttribute('muted', '');
        v.style.cssText = "position: absolute; width: 1px; height: 1px; opacity: 0.01; pointer-events: none;";
        renderOverlay.appendChild(v);
        return v;
      }

      let videoA = createHiddenVideo();
      let videoB = createHiddenVideo();
      
      async function preloadVideo(videoEl, blob) {
        const url = URL.createObjectURL(blob);
        videoEl.src = url;
        await new Promise((resolve) => { videoEl.onloadeddata = resolve; });

        try {
          await videoEl.play();
          await new Promise((resolve) => {
            if (videoEl.requestVideoFrameCallback) {
              videoEl.requestVideoFrameCallback(() => resolve());
            } else {
              requestAnimationFrame(resolve);
            }
          });
        } catch (e) {
        
        }

        videoEl.pause();
        videoEl.currentTime = 0;

        await new Promise((resolve) => {
          let resolved = false;
          const done = () => {
            if (resolved) return;
            resolved = true;
            videoEl.removeEventListener('seeked', done);
            resolve();
          };
          videoEl.addEventListener('seeked', done);
          setTimeout(done, 150); 
        });

        return url;
      }
     
      async function playAndWaitFrame(videoEl) {
        await videoEl.play();
        if (videoEl.requestVideoFrameCallback) {
          await new Promise((resolve) => {
            videoEl.requestVideoFrameCallback(() => resolve());
          });
        } else {
          await new Promise((resolve) => requestAnimationFrame(resolve));
        }
      }
      const placeholderCanvas = document.createElement('canvas');
      placeholderCanvas.width = 1146;
      placeholderCanvas.height = 645;
      const placeholderCtx = placeholderCanvas.getContext('2d');
      let hasPlaceholder = false;

      let activeVideo = videoA;
      let bufferVideo = videoB;
      let activeUrl = await preloadVideo(activeVideo, items[0].videoBlob);
      await playAndWaitFrame(activeVideo);

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const containerWidth = 1146;
        const containerHeight = 645;
        const videoX = (canvas.width - containerWidth) / 2;
        const videoY = (canvas.height - containerHeight) / 2;
        let nextPreloadPromise = null;
        if (i + 1 < items.length) {
          nextPreloadPromise = preloadVideo(bufferVideo, items[i + 1].videoBlob);
        }

        let isCurrentVideoPlaying = true;
        activeVideo.onended = () => { isCurrentVideoPlaying = false; };

        while (isCurrentVideoPlaying) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (bgImg.complete && bgImg.naturalWidth !== 0) {
            ctx.drawImage(bgImg, bgSx, bgSy, bgSw, bgSh, 0, 0, canvas.width, canvas.height);
          } else {
            ctx.fillStyle = "#1c1c1e";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          const targetRatio = containerWidth / containerHeight;
          const videoRatio = activeVideo.videoWidth / activeVideo.videoHeight;
          let drawWidth, drawHeight;

          if (videoRatio > targetRatio) {
            drawHeight = containerHeight;
            drawWidth = containerHeight * videoRatio;
          } else {
            drawWidth = containerWidth;
            drawHeight = containerWidth / videoRatio;
          }

          const offsetX = videoX - (drawWidth - containerWidth) / 2;
          const offsetY = videoY - (drawHeight - containerHeight) / 2;

          ctx.save();
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(videoX, videoY, containerWidth, containerHeight, 24);
          } else {
            ctx.rect(videoX, videoY, containerWidth, containerHeight);
          }
          ctx.clip();

          const isFrameReady = activeVideo.readyState >= 2;

          if (isFrameReady) {
            if ((item.facingMode || "user") === "user") {
              ctx.translate(videoX + containerWidth / 2, 0);
              ctx.scale(-1, 1);
              ctx.translate(-(videoX + containerWidth / 2), 0);
            }
            ctx.drawImage(activeVideo, offsetX, offsetY, drawWidth, drawHeight);
          } else if (hasPlaceholder) {
            ctx.drawImage(placeholderCanvas, videoX, videoY, containerWidth, containerHeight);
          }
          ctx.restore();

          if (isFrameReady) {
            placeholderCtx.clearRect(0, 0, placeholderCanvas.width, placeholderCanvas.height);
            placeholderCtx.drawImage(canvas, videoX, videoY, containerWidth, containerHeight, 0, 0, containerWidth, containerHeight);
            hasPlaceholder = true;
          }

          ctx.fillStyle = "white";
          ctx.font = "600 49px -apple-system, sans-serif";
          ctx.textAlign = "left";
          ctx.textBaseline = "top";
          ctx.fillText(item.recordTime || "00:00", videoX + 22, videoY + 22);

          ctx.font = "bold 55px -apple-system, sans-serif";
          ctx.textBaseline = "middle";
          const cleanText = (item.altitudeText || "⛰️해발 0m").trim();
          ctx.textAlign = "left";
          const boxCenterX = videoX + (containerWidth / 2);
          const metrics = ctx.measureText(cleanText);
          const visualWidth = metrics.actualBoundingBoxRight - metrics.actualBoundingBoxLeft;
          const drawX = boxCenterX - metrics.actualBoundingBoxLeft - (visualWidth / 2);
          ctx.fillText(cleanText, drawX, videoY + (containerHeight / 2));

          // Start after the first composite is painted, never on the empty canvas.
          if (canvasRecorder.state === 'inactive') canvasRecorder.start();
          const currentProgress = activeVideo.duration ? (activeVideo.currentTime / activeVideo.duration) : 0;
          const percent = Math.min(99, Math.round(((i + currentProgress) / items.length) * 100));

          renderStatus.innerText = `🎞️ 고도필름 제작 중... (${percent}%)`;
          totalDownloadBtn.innerText = `🎞️ 고도필름 제작 중... (${percent}%)`;

          await new Promise(requestAnimationFrame);
        }
        const finishedVideo = activeVideo;
        const finishedUrl = activeUrl;

        if (nextPreloadPromise) {
          activeUrl = await nextPreloadPromise;
          const temp = activeVideo;
          activeVideo = bufferVideo;
          bufferVideo = temp;
          await playAndWaitFrame(activeVideo);
        }
        URL.revokeObjectURL(finishedUrl);
        finishedVideo.pause();
        finishedVideo.src = "";
        finishedVideo.load();
      }

      videoA.remove();
      videoB.remove();
      renderStatus.innerText = "🎞️ 고도필름 제작 중... (100%)";
      totalDownloadBtn.innerText = "🎞️ 고도필름 제작 중... (100%)";
      await new Promise(resolve => setTimeout(resolve, 500));
      canvasRecorder.stop();
    } catch (err) {
      console.error("전체 영상 생성 에러:", err);
      alert("필름 현상에 실패했습니다.");
      renderOverlay.close();
      renderOverlay.querySelectorAll('video, canvas').forEach(node => node.remove());
      totalDownloadBtn.innerHTML = originalBtnText;
      totalDownloadBtn.disabled = false;
    }
  };
}

if (totalDownloadBtn) {
  totalDownloadBtn.addEventListener('click', generateTotalLogVideo);
}

async function initApp() {
  const splash = document.getElementById("splash-screen");
  try {
    await initDatabase();
    await loadSavedVideos("");
  } catch (error) {
    console.error("앱 초기화 실패:", error);
    const message = document.createElement("p");
    message.setAttribute("role", "alert");
    message.textContent = "영상 저장 공간을 열지 못했습니다.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.textContent = "다시 시도";
    retry.addEventListener("click", () => window.location.reload());
    splash.replaceChildren(message, retry);
    document.getElementById("main-container").inert = true;
    retry.focus();
    return;
  }
  startCameraClock();
  if (window.refreshProjectGrid) {
    window.refreshProjectGrid();
  }
  setTimeout(() => {
    if (splash) {
      splash.classList.add('fade-out');
    }
  }, 2800);
}

initApp();
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.log('SW 등록 실패:', err));
  });
}

(function initHelpGuide() {
  const helpBtn = document.getElementById('help-icon-btn');
  const overlay = document.getElementById('help-lightbox-overlay');
  if (!helpBtn || !overlay) return;

  const track = overlay.querySelector('#help-lightbox-track');
  const dots = overlay.querySelectorAll('.help-lightbox-dot');
  const wrap = overlay.querySelector('#help-lightbox-wrap');
  const prevBtn = overlay.querySelector('#help-lightbox-prev');
  const nextBtn = overlay.querySelector('#help-lightbox-next');
  const closeBtn = overlay.querySelector('#help-lightbox-close');

  let guideIndex = 0;
  const guideTotal = dots.length;

  function renderGuide(animate = true) {
    track.style.transition = animate ? 'transform 0.32s cubic-bezier(0.16, 1, 0.3, 1)' : 'none';
    track.style.transform = `translateX(-${guideIndex * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === guideIndex));
  }

  function openGuide() {
    guideIndex = 0;
    renderGuide(false);
    overlay.style.display = 'flex';
    void overlay.offsetWidth;
    overlay.classList.add('show');

    if (!isHelpGuideOpen) {
      isHelpGuideOpen = true;
      history.pushState({ helpGuide: true }, '');
    }
  }

  function closeGuide(isBackGesture = false) {
    overlay.classList.remove('show');
    setTimeout(() => { overlay.style.display = 'none'; }, 250);

    if (isHelpGuideOpen && !isBackGesture) {
      isHelpGuideOpen = false;
      if (history.state && history.state.helpGuide) {
        history.back();
      }
    } else {
      isHelpGuideOpen = false;
    }
  }
  window.closeHelpGuideOnBack = () => closeGuide(true);


  function goPrev() {
    guideIndex = (guideIndex - 1 + guideTotal) % guideTotal;
    renderGuide(true);
  }
  function goNext() {
    guideIndex = (guideIndex + 1) % guideTotal;
    renderGuide(true);
  }

  helpBtn.addEventListener('click', (e) => { e.stopPropagation(); openGuide(); });
  closeBtn.addEventListener('click', (e) => { e.stopPropagation(); closeGuide(); });
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeGuide(); });
  prevBtn.addEventListener('click', (e) => { e.stopPropagation(); goPrev(); });
  nextBtn.addEventListener('click', (e) => { e.stopPropagation(); goNext(); });
  dots.forEach(dot => {
    dot.addEventListener('click', (e) => {
      e.stopPropagation();
      guideIndex = parseInt(dot.getAttribute('data-idx'));
      renderGuide(true);
    });
  });

  let gStartX = 0, gStartY = 0, gDragging = false, gDeltaX = 0;

  wrap.addEventListener('touchstart', (e) => {
    e.stopPropagation();
    gStartX = e.touches[0].clientX;
    gStartY = e.touches[0].clientY;
    gDragging = true;
    gDeltaX = 0;
    track.style.transition = 'none';
  }, { passive: true });

  wrap.addEventListener('touchmove', (e) => {
    if (!gDragging) return;
    e.stopPropagation();
    const dx = e.touches[0].clientX - gStartX;
    const dy = e.touches[0].clientY - gStartY;
    if (Math.abs(dx) > Math.abs(dy)) e.preventDefault();
    gDeltaX = dx;
    const percent = (gDeltaX / wrap.clientWidth) * 100;
    track.style.transform = `translateX(calc(-${guideIndex * 100}% + ${percent}%))`;
  }, { passive: false });

  wrap.addEventListener('touchend', (e) => {
    if (!gDragging) return;
    e.stopPropagation();
    gDragging = false;
    if (gDeltaX < -50) {
      goNext();
    } else if (gDeltaX > 50) {
      goPrev();
    } else {
      renderGuide(true);
    }
  });
})();

