// axis2//COLORS
var Colors = {
    skyBlue: 0x86ebcc,
    ground: 0x332609,
    golden: 0xebaf2a,
    white: 0xffffff,
    grey: 0xc7c9c8
};

// THREEJS RELATED VARIABLES

var camera, fieldOfView, aspectRatio, nearPlane, farPlane,
    renderer, container;
var characterSelectCamera, stageSelectCamera, modeSelectCamera, postGameCamera;

var numPlayers = 2;
var omegaOn = false;
var isDay = true;

var mediaElement;
var playingM = false;
var hitBoxesOn = false;
var trackPlayer = false;
var mobileMode = false;
var drawRays = false;
var devMode = false;
var statsOn;
var stats;

var raycaster = new THREE.Raycaster();
var mouse = new THREE.Vector2();
var controls;

var helpOn = true;


var modes = ["normal", "options"];
var modeBlocks = [];


//menu boolean
var inMainMenu = false;
var titleClicked = false;
var selectingTitle = true;


//mode boolean
var inModeSelect = false;
var modeSelected = false;
var SELECTEDMODE;

//character boolean
var inCharSelect = false;
var p1InPosition = false
var p2InPosition = false;
var charactersSelected = false;
var selectedPlayer1, selectedPlayer2;
var p1SelectorMesh, p2SelectorMesh;
var characterSelectScene;

//stage boolean
var inStageSelect = false;
var stageSelected = false;
var HIGHLITED;
var selectableStages = [];
var selectedStage;
var stage;
var mapScene;
var currentLights = [];
var currentSpotLight = undefined;

//game booleans
var inGame = false;
var countDown = false;
var winner = -1;
var gameStarted = false;

//postgame boolean
var inPostGame = false;
var gameOver = false;
var roundOver = false;

var player1Info = {
    damageDealt: 0,
    damageReceived: 0,
    inAirDuration: 0,
    totalAttacksCast: 0,
    totalAttacksHit: 0,
}
var player2Info = {
    damageDealt: 0,
    damageReceived: 0,
    inAirDuration: 0,
    totalAttacksCast: 0,
    totalAttacksHit: 0,
}



//SCREEN & MOUSE VARIABLES

var HEIGHT, WIDTH

//INIT THREE JS, SCREEN AND MOUSE EVENTS

function createCameraRender() {

  //already built (it makes a WebGL canvas + window listeners), so just make sure
  //the canvas lives in the current #glcanvas div instead of creating another one
  if(renderer){
    var existing = document.getElementById('glcanvas');
    if(existing && renderer.domElement.parentNode !== existing){
      existing.appendChild(renderer.domElement);
      container = existing;
    }
    return;
  }

  HEIGHT = window.innerHeight;
  WIDTH = window.innerWidth;

  aspectRatio = WIDTH / HEIGHT;
  fieldOfView = 60;
  nearPlane = 1;
  farPlane = 10000;
  camera = new THREE.PerspectiveCamera(
      fieldOfView,
      aspectRatio,
      nearPlane,
      farPlane
    );
  //
  camera.position.x = 0;
  camera.position.z = 120;
  camera.position.y = 40;

  stageSelectCamera = new THREE.PerspectiveCamera(
      30,
      aspectRatio,
      nearPlane,
      farPlane
    );

  stageSelectCamera.position.x = 0;
  stageSelectCamera.position.z = 120;
  stageSelectCamera.position.y = 40;

  modeSelectCamera = new THREE.PerspectiveCamera(
      fieldOfView,
      aspectRatio,
      nearPlane,
      farPlane
    );

  characterSelectCamera = new THREE.PerspectiveCamera(
      25,
      aspectRatio,
      nearPlane,
      farPlane
    );

    postGameCamera = new THREE.PerspectiveCamera(
        fieldOfView,
        aspectRatio,
        nearPlane,
        farPlane
    );



  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setSize(WIDTH, HEIGHT);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container = document.getElementById('glcanvas');
  container.appendChild(renderer.domElement);


  window.addEventListener('resize', handleWindowResize, false);
  window.addEventListener('mousemove', onMouseMove, false);
  window.addEventListener('mousedown', onMouseDown, false);


}

// HANDLE SCREEN EVENTS

function handleWindowResize() {
  HEIGHT = window.innerHeight;
  WIDTH = window.innerWidth;

  renderer.setSize(WIDTH, HEIGHT);
  camera.aspect = WIDTH / HEIGHT;
  camera.updateProjectionMatrix();

  stageSelectCamera.aspect = WIDTH / HEIGHT;
  stageSelectCamera.updateProjectionMatrix();

  characterSelectCamera.aspect = WIDTH / HEIGHT;
  characterSelectCamera.updateProjectionMatrix();


  postGameCamera.aspect = WIDTH / HEIGHT;
  postGameCamera.updateProjectionMatrix();

}


//THIS IS THE GAME LOOP
//game logic runs at a fixed 60 updates per second (independent of monitor refresh rate),
//rendering happens once per requestAnimationFrame. On displays faster than 60Hz the moving
//models are drawn partway between their last two logic states (see interpolation below),
//so motion stays smooth instead of each logic state being shown for several frames.
var STEP_MS = 1000/60;
var MAX_STEPS = 5;
var lastLoopTime = 0;
var accumulator = 0;

function loop(timestamp) {

  //requestAnimationFrame's timestamp is the frame's time, steadier than performance.now()
  var now = (typeof timestamp === "number") ? timestamp : performance.now();
  accumulator += now - lastLoopTime;
  lastLoopTime = now;

  var steps = 0;
  while(accumulator >= STEP_MS && steps < MAX_STEPS && !roundOver){
      snapshotInterpolation();
      doUpdates();
      accumulator -= STEP_MS;
      steps++;
  }
  //too far behind (tab was hidden, slow machine): drop the backlog instead of spiralling
  if(steps == MAX_STEPS){
      accumulator = 0;
  }

  if(!roundOver){
      applyInterpolation(accumulator / STEP_MS);
      updateCamera();
  }
  renderer.render(stage.scene, camera);
  restoreInterpolation();
  // console.log(renderer.info);
  if(statsOn){
      stats.update();
  }

  if(!roundOver){
      requestAnimationFrame(loop);
  }
  else{

      removeElementById("timerBox");
      removeElementById("player1Box");
      removeElementById("player2Box");
      removeHelpModal();
      stopMusic();
      clearTrails();

      roundOver = false;
      gameOver = false;
      inGame = false;
      buildPostGame();
  }


  // if(winner == -1){
  //   camera.position.set((stage.player1.model.position.x+stage.player2.model.position.x)/2,(stage.player1.model.position.y+stage.player2.model.position.y)/2+50,stage.player1.model.position.z+120);
  //   camera.lookAt((stage.player1.model.position.x+stage.player2.model.position.x)/2,(stage.player1.model.position.y+stage.player2.model.position.y)/2,stage.stageBlocks[0].model.position.z);
  // }
  // else if(winner == 1){
  //   camera.position.set(stage.player1.model.position.x,stage.player1.model.position.y+0,stage.player1.model.position.z+50);
  //   camera.lookAt(stage.player1.model.position.x,stage.player1.model.position.y,stage.player1.model.position.z);
  // }
  // else if(winner == 2){
  //   camera.position.set(stage.player2.model.position.x,stage.player2.model.position.y+0,stage.player2.model.position.z+50);
  //   camera.lookAt(stage.player2.model.position.x,stage.player2.model.position.y,stage.player2.model.position.z);
  // }


}

//camera follows the (interpolated) players; called right before each render
function updateCamera(){
    if(trackPlayer){
      camera.position.set(stage.player1.model.position.x,stage.player1.model.position.y+50,stage.player1.model.position.z+120);
      if(stage.player1.model.position.x < 0){
        camera.lookAt(stage.player1.model.position.x*+stage.player1.model.position.x*-0.005,stage.player1.model.position.y,stage.player1.model.position.z);
      }
      else{
        camera.lookAt(stage.player1.model.position.x*+stage.player1.model.position.x*0.005,stage.player1.model.position.y,stage.player1.model.position.z);

      }

    }
    else{
      camera.position.set((stage.player1.model.position.x+stage.player2.model.position.x)/2,(stage.player1.model.position.y+stage.player2.model.position.y)/2+50,stage.player1.model.position.z+120+Math.abs(stage.player1.model.position.x-stage.player2.model.position.x)*0.1);
      camera.lookAt((stage.player1.model.position.x+stage.player2.model.position.x)/2,(stage.player1.model.position.y+stage.player2.model.position.y)/2,stage.stageBlocks[0].model.position.z);
      if(camera.position.x < -90){
          camera.position.x = -90;
      }
      if(camera.position.x > 90){
          camera.position.x = 90;
      }
      if(camera.position.y < -40){
          camera.position.y = -40;
      }
      if(camera.position.y > 100){
          camera.position.y = 100;
      }
    }
}

//RENDER INTERPOLATION
//Before each logic step the transforms of everything that moves are saved as "previous".
//When drawing, each object is set between previous and current by alpha (how far we are
//into the next step), rendered, then put back so game logic never sees blended values.
//The exact Euler rotation is what gets put back: rebuilding it from a quaternion can give
//different but equivalent angles (e.g. x=PI, z=PI), and code that does rotation.y += ...
//would then build on those and leave the model upside down.
//A jump bigger than INTERP_TELEPORT (respawn, snow wrapping) is drawn as-is, not blended.
var INTERP_TELEPORT = 30;
var interpStates = new Map();
var interpActive = [];

function interpTargets(callback){
    for(var i = 0; i < stage.players.length; i++){
        var p = stage.players[i];
        if(p.model){ p.model.traverse(callback); }
        if(p.secondary){ p.secondary.traverse(callback); }
        if(p.slicesToken){ p.slicesToken.traverse(callback); }
        if(p.fsToken){ p.fsToken.traverse(callback); }
    }
    //only the snow group itself moves, not each flake
    if(stage.snow){ callback(stage.snow); }
}

function snapshotInterpolation(){
    interpTargets(function(obj){
        var st = interpStates.get(obj);
        if(!st){
            st = {pos: new THREE.Vector3(), quat: new THREE.Quaternion(), scale: new THREE.Vector3(),
                  curPos: new THREE.Vector3(), curQuat: new THREE.Quaternion(), curRot: new THREE.Euler(), curScale: new THREE.Vector3()};
            interpStates.set(obj, st);
        }
        st.pos.copy(obj.position);
        st.quat.copy(obj.quaternion);
        st.scale.copy(obj.scale);
    });
}

function applyInterpolation(alpha){
    alpha = Math.max(0, Math.min(1, alpha));
    interpActive.length = 0;
    interpTargets(function(obj){
        var st = interpStates.get(obj);
        if(!st || st.pos.distanceTo(obj.position) > INTERP_TELEPORT){
            return;
        }
        st.curPos.copy(obj.position);
        st.curQuat.copy(obj.quaternion);
        st.curRot.copy(obj.rotation);
        st.curScale.copy(obj.scale);
        obj.position.lerpVectors(st.pos, st.curPos, alpha);
        THREE.Quaternion.slerp(st.quat, st.curQuat, obj.quaternion, alpha);
        obj.scale.lerpVectors(st.scale, st.curScale, alpha);
        interpActive.push(obj);
    });
}

function restoreInterpolation(){
    for(var i = 0; i < interpActive.length; i++){
        var obj = interpActive[i];
        var st = interpStates.get(obj);
        obj.position.copy(st.curPos);
        obj.rotation.copy(st.curRot);
        obj.scale.copy(st.curScale);
        obj.updateMatrixWorld(true);
    }
    interpActive.length = 0;
}

function resetInterpolation(){
    interpStates.clear();
    interpActive.length = 0;
}

//SPEED TRAILS
//A copy of the character is left behind each tick while it moves fast (after a big hit).
//Lifetimes count logic ticks rather than milliseconds so the trail looks the same at any
//frame rate.
var TRAIL_TICKS = 6;
var trails = [];

function spawnTrail(model){
    var trail = model.clone();
    stage.scene.add(trail);
    trails.push({obj: trail, age: 0});
}

function updateTrails(){
    for(var i = trails.length - 1; i >= 0; i--){
        var t = trails[i];
        t.age++;
        if(t.age > TRAIL_TICKS){
            stage.scene.remove(t.obj);
            trails.splice(i, 1);
        }
    }
}

function clearTrails(){
    for(var i = 0; i < trails.length; i++){
        stage.scene.remove(trails[i].obj);
    }
    trails.length = 0;
}

//small null-safe DOM / resource helpers used when a match ends or starts
function removeElementById(id){
    var el = document.getElementById(id);
    if(el && el.parentNode){
        el.parentNode.removeChild(el);
    }
}

//removes every help box (and the wrapper div it was created in), whichever screen made it
function removeHelpModal(){
    var help;
    while((help = document.getElementById("myModal")) != null){
        var wrapper = help.parentNode;
        if(wrapper && wrapper.id != "container" && wrapper.parentNode){
            wrapper.parentNode.removeChild(wrapper);
        }
        else if(wrapper){
            wrapper.removeChild(help);
        }
        else{
            break;
        }
    }
}

function stopMusic(){
    if(mediaElement){
        mediaElement.pause();
    }
    playingM = false;
}

//frees the GPU buffers of everything in a scene (three.js doesn't do this when a scene is dropped)
function disposeScene(scene){
    if(!scene){
        return;
    }
    scene.traverse(function(o){
        if(o.geometry && o.geometry.dispose){
            o.geometry.dispose();
        }
        if(o.material){
            var mats = Array.isArray(o.material) ? o.material : [o.material];
            for(var i = 0; i < mats.length; i++){
                if(mats[i].map && mats[i].map.dispose){
                    mats[i].map.dispose();
                }
                if(mats[i].dispose){
                    mats[i].dispose();
                }
            }
        }
        if(o.shadow && o.shadow.map){
            o.shadow.map.dispose();
            o.shadow.map = null;
        }
    });
}

var controllersConnected = false;


function doUpdates(){
    //age last tick's trails before the players add new ones this tick
    updateTrails();

    if(controllersConnected){
        updateInputsPlayer1();
        updateInputsPlayer2();
    }


      stage.player1.update();
      stage.player1.animate();

      stage.player2.update();
      stage.player2.animate();

    stage.update();

    //collision rays and snow are part of the physics tick, so they run in the fixed step too
    if(!roundOver){
        if(stage.snowing){
            rotateSnow();
        }
        lookDirection([1,0,0]);
        lookDirection([-1,0,0]);
        lookDirection([0,1,0]);
        lookDirection([0,-1,0]);
    }

}
let interval;

function initGame() {

  THREEx.FullScreen.bindKey({ charCode : 'l'.charCodeAt(0) });
  document.onkeydown = handleKeyDown;
  document.onkeyup = handleKeyUp;

  setUpGamePads();


  buildTitleScreen();

}

var p1GamePadR = [false, false, false, false];
var p1GamePadL = [false, false, false, false];
var p1Control = [0,0,0,0];

var p2GamePadR = [false, false, false, false];
var p2GamePadL = [false, false, false, false];
var p2Control = [0,0,0,0];


//creates the stage and calls the main loop
function initializeWorld(){
    inGame = true;
    controls = undefined;

    //reset all per-match state so a rematch starts clean
    winner = -1;
    gameStarted = false;
    countDown = false;
    roundOver = false;
    gameOver = false;
    hitBoxesOn = false;
    drawRays = false;
    stopMusic();
    mediaElement = undefined;

    //free the previous match / menu scenes (stage.scene is replaced by stage.init())
    if(stage && stage.scene){
        disposeScene(stage.scene);
    }
    disposeScene(postGameScene);
    disposeScene(characterSelectScene);
    disposeScene(mapScene);

    player1Info = {
        damageDealt: 0,
        damageReceived: 0,
        inAirDuration: 0,
        totalAttacksCast: 0,
        totalAttacksHit: 0,
    }
    player2Info = {
        damageDealt: 0,
        damageReceived: 0,
        inAirDuration: 0,
        totalAttacksCast: 0,
        totalAttacksHit: 0,
    }


    if(!devMode){
        stage = selectedStage.stageData;
    }
    //omegaOn = selectedStage.omega;
    //isDay = selectedStage.daytime;
    stage.init();
    console.log(stage);

    camera.lookAt(stage.stageBlocks[0].model.position.x,stage.stageBlocks[0].model.position.y+10,stage.stageBlocks[0].model.position.z);

    //just if game starts use this


    var listener = new THREE.AudioListener();
    var audio = new THREE.Audio( listener );

    //Music load
    console.log(stage.bgm);
    mediaElement = new Audio(stage.bgm);
    mediaElement.loop = true;


    if(helpOn){
      var container = document.getElementById("container");
      var modalDiv = document.createElement("div");
      modalDiv.className = "modal";
      //.modal is display:none by default, which would hide the help box inside it
      modalDiv.style.display = "block";
      modalDiv.style.pointerEvents = "none";
      modalDiv.innerHTML = '<div class="modal-content" id = "myModal"><div class="modal-header"><h2>Game Help</h2></div><div class="modal-body"><p>Player 1</p><p>WASD to move, J to use basic attack, K to use special attack</p>'+
                          '<p>Player 2</p><p>Arrow Keys to move, 1 to use basic attack, 2 to use special attack</p>'+
                          '<p>Fight the other player but don\'t fall off the stage!</p><p>Press h to toggle hitboxes for hitboxes</p>'+
                          '<div class="modal-footer1" id = "closeButton"><h3>Close Help</h3></div>'+
                          '<div class="modal-footer2" id = "noHelp"><h3>Don\'t Show Again</h3></div></div>';
      container.appendChild(modalDiv)


      var modal = document.getElementById("myModal");

      modal.style.display = "block";
      modal.style.pointerEvents = "auto";

      var close = document.getElementById("closeButton");
      close.onclick = function(event) {
        modal.style.display = "none";
      }
      var helpButton = document.getElementById("noHelp");
      helpButton.onclick = function(event) {
        modal.style.display = "none";
        helpOn = false;
      }
    }

    //start the fixed timestep clock so the first frame runs exactly one update
    accumulator = 0;
    lastLoopTime = performance.now() - STEP_MS;
    resetInterpolation();
    clearTrails();
    loop();
}

function setUpGamePads(){
    window.addEventListener("gamepadconnected", function(e) {
      controllersConnected = true;
      const gamepad = e.gamepad;
      console.log(`Gamepad connected at index ${gamepad.index}: ${gamepad.id}.
                  ${gamepad.buttons.length} buttons, ${gamepad.axes.length} axes.`);
      //browsers only refresh gamepad state when it is polled
      startGamepadPolling();
    });

    window.addEventListener("gamepaddisconnected", function(e) {
      var pads = navigator.getGamepads ? navigator.getGamepads() : [];
      var anyLeft = false;
      for(var i = 0; i < pads.length; i++){
          if(pads[i] && pads[i].connected){
              anyLeft = true;
          }
      }
      if(!anyLeft){
          controllersConnected = false;
          stopGamepadPolling();
          //forget old state and let go of anything the pads were holding
          pollGamepads();
          if(inGame && stage && stage.player1 && stage.player2){
              updateInputsPlayer1();
              updateInputsPlayer2();
          }
      }
    });

    if (!('ongamepadconnected' in window)) {
      // No gamepad events available, poll instead.
      startGamepadPolling();
    }

}

function startGamepadPolling(){
    //only ever one polling timer
    if(interval === undefined){
        interval = setInterval(pollGamepads, 10);
    }
}

function stopGamepadPolling(){
    if(interval !== undefined){
        clearInterval(interval);
        interval = undefined;
    }
}

var pressedButtons1 = [];
var axis1 = [];
var padConnected1 = false;

var pressedButtons2 = [];
var axis2 = [];
var padConnected2 = false;

var allAxis = [];

function pollGamepads() {
  // Grab a list of gamepads that are currently connected or a empty array
  const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
  //gamepad 0 is player 1, gamepad 1 is player 2
  pressedButtons1 = [];
  axis1 = [];
  pressedButtons2 = [];
  axis2 = [];
  padConnected1 = false;
  padConnected2 = false;

  for(let g = 0; g < 2 && g < gamepads.length; g++) {
    const gp = gamepads[g];
    if(!gp) {
      continue;
    }
    const pressed = (g == 0) ? pressedButtons1 : pressedButtons2;
    const axes = (g == 0) ? axis1 : axis2;

    // Loop through all gamepad buttons
    for(let b = 0; b < gp.buttons.length; b++) {
        pressed[b] = !!gp.buttons[b].pressed;
    }

    //always copy the axes (including 0) so letting go of the stick is seen
    for(let a = 0; a < gp.axes.length; a++){
        axes[a] = gp.axes[a] || 0;
    }

    if(g == 0){
        padConnected1 = true;
    }
    else{
        padConnected2 = true;
    }
    controllersConnected = true;
  }

}

//true if any button in the (sparse/boolean) array is pressed
function anyButtonPressed(pressed){
    for(var i = 0; i < pressed.length; i++){
        if(pressed[i]){
            return true;
        }
    }
    return false;
}

//stick has to be pushed this far (0-1) before it counts as a direction
var STICK_DEADZONE = 0.5;
//whether each player's gamepad was driving their held keys last update
var padHadControl = [false, false];

function releaseGamepadKeys(player){
    player.heldKeys.left = false;
    player.heldKeys.right = false;
    player.heldKeys.up = false;
    player.heldKeys.down = false;
    player.heldKeys.attack1 = false;
    player.heldKeys.attack2 = false;
    player.movingL = false;
    player.movingR = false;
}

//turns one gamepad's buttons/axes into the same heldKeys the keyboard sets
//buttons: 0 = special attack, 1 = basic attack, 2/3 = jump, 12/13 = dpad up/down
//left stick: left/right to move, up (negative Y) to jump, down (positive Y) to drop
function updateGamepadPlayer(player, index, connected, pressed, axes){
    if(!connected){
        //pad went away: let go of everything it was holding (keyboard keys are left alone otherwise)
        if(padHadControl[index]){
            padHadControl[index] = false;
            releaseGamepadKeys(player);
        }
        return;
    }
    padHadControl[index] = true;

    if(!player.canMove){
        return;
    }

    var hk = player.heldKeys;
    var stickX = axes.length >= 2 ? axes[0] : 0;
    var stickY = axes.length >= 2 ? axes[1] : 0;

    //left / right
    if(stickX < -STICK_DEADZONE){
        hk.left = true;
        hk.right = false;
        player.movingR = false;
    }
    else if(stickX > STICK_DEADZONE){
        hk.right = true;
        hk.left = false;
        player.movingL = false;
    }
    else{
        hk.left = false;
        hk.right = false;
        player.movingL = false;
        player.movingR = false;
    }

    //up / down (stick up is a negative Y value)
    var wantUp = stickY < -STICK_DEADZONE || pressed[2] || pressed[3] || pressed[12];
    var wantDown = stickY > STICK_DEADZONE || pressed[13];
    hk.up = !!wantUp;
    hk.down = !!wantDown;
    if(wantDown){
        player.jumping = false;
    }
    if(wantUp){
        if(hk.attack2 && player.canRecover && !player.isRecover){
            if(!player.sleeping){
                player.recover();
                player.canJump = false;
            }
        }
        player.jump();
    }

    //attacks
    hk.attack2 = !!pressed[0];
    if(hk.attack2){
        player.doAnyAttack();
    }
    hk.attack1 = !!pressed[1];
    if(hk.attack1){
        player.doAnyAttack();
    }
}

function updateInputsPlayer1(){
    updateGamepadPlayer(stage.player1, 0, padConnected1, pressedButtons1, axis1);
}

function updateInputsPlayer2(){
    updateGamepadPlayer(stage.player2, 1, padConnected2, pressedButtons2, axis2);
}
