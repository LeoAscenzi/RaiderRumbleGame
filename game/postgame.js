var postGameScene;

function postGameLoop(){
    postGameCamera.position.set(0,15,45);
    postGameCamera.lookAt(0,0,0);

    if(controllersConnected){
        checkAllButtons();
    }

    if(inPostGame){
        requestAnimationFrame(postGameLoop);
        renderer.render(postGameScene, postGameCamera);
    }

}

//replaces a character's model with a newly built one in its default pose
function resetPlayerModel(player){
    if(player === raider || player === raider1){
        player.model = createBasicCharacterMesh(0,0,0);
    }
    else if(player === pingu || player === pingu1){
        player.model = createPinguMesh(0,0,0);
    }
    else if(player === anh || player === anh1){
        player.model = createAnhMesh(0,0,0);
    }
}

function buildPostGame(){

    inPostGame = true;
    gameStarted = false;

    postGameScene = new THREE.Scene();

    player1Info.damageReceived = player2Info.damageDealt;
    player2Info.damageReceived = player1Info.damageDealt;

    var playerInfos = [player1Info, player2Info];
    console.log(player1Info);
    console.log(player2Info);

    noonLights(postGameScene);
    for(var i = 0; i < stage.players.length; i++){
        var playerStandMesh = createBasicBoxMesh(1+Math.random()*3);
        postGameScene.add(playerStandMesh);
        playerStandMesh.position.x = -25 + i*45;
        playerStandMesh.position.y = 0;
        playerStandMesh.position.z = 0;

        //swap in a fresh model so the end screen (and character select, which clones
        //these models) never shows a pose left over from the match, e.g. Anh asleep
        resetPlayerModel(stage.players[i]);
        postGameScene.add(stage.players[i].model);
        stage.players[i].model.position.set(-25+i*45, 10, 0);

    }

    renderer.render(postGameScene, postGameCamera);

    postGameCamera.position.set(0,0,10);
    postGameCamera.lookAt(0,0,0);

    var container = document.getElementById("container");

    var statsCont = document.createElement("div");
    statsCont.id = "statsContainer";
    container.appendChild(statsCont);

    for(var i = 0; i < numPlayers; i++){
        var statsDiv = document.createElement("div");
        statsDiv.id = "p"+(i+1)+"Stats";
        var pMessage = "";
        // if(i == 0){
        //     for(var j = 0; j < )
        // }
        statsDiv.innerHTML = "<br style = 'position:relative;left:40%;font-size:1.0em;'>Stats:"
        +"<br style = 'font-size:1.0em;'>Damage Dealt: "+playerInfos[i].damageDealt+" %"
        +"<br style = 'font-size:1.0em;'>Damage Recieved: "+playerInfos[i].damageReceived+" %"
        +"<br style = 'font-size:1.0em;'>Total Attacks: "+playerInfos[i].totalAttacksCast+""
        +"<br style = 'font-size:1.0em;'>Total Attacks Hit: "+playerInfos[i].totalAttacksHit+""
        +"<br style = 'font-size:1.0em;'>Hit Percentage: "+Math.round(100*(playerInfos[i].totalAttacksHit/playerInfos[i].totalAttacksCast))+" %"
        statsCont.appendChild(statsDiv);
    }

    var lockInDiv = document.createElement("div");
    lockInDiv.id = "lockInReady";
    if(controllersConnected){
        lockInDiv.innerHTML = "Press B to Play Again!"
    }
    else{
        lockInDiv.innerHTML = "Press Space to Play Again!"
    }
    lockInDiv.style.width = "25%";
    lockInDiv.style.left = "35%";
    container.appendChild(lockInDiv);

    var charSelBan = document.createElement("div");
    charSelBan.id = "characterSelectBanner";
    charSelBan.innerHTML = "Game! Duration: "+Math.round(stage.timer/60);
    container.appendChild(charSelBan)

    var p1WinMessage = document.createElement("div");
    p1WinMessage.id = "p1WinMessage";
    if(winner == 1){
        p1WinMessage.innerHTML = "Winner!";
    }
    else{
        p1WinMessage.innerHTML = "2nd Place!";
    }

    container.appendChild(p1WinMessage);

    var p2WinMessage = document.createElement("div");
    p2WinMessage.id = "p2WinMessage";
    if(winner == 2){
        p2WinMessage.innerHTML = "Winner!";
    }
    else{
        p2WinMessage.innerHTML = "2nd Place!";
    }
    container.appendChild(p2WinMessage);


    postGameLoop();

}

function playAgain(){
    //RESET ALL VARIABLES
    var boxVar;

    boxVar = document.getElementById("lockInReady");
    if(boxVar != undefined){
        boxVar.parentNode.removeChild(boxVar);
    }

    boxVar = document.getElementById("characterSelectBanner");
    if(boxVar != undefined){
        boxVar.parentNode.removeChild(boxVar);
    }

    boxVar = document.getElementById("statsContainer");
    if(boxVar != undefined){
        boxVar.parentNode.removeChild(boxVar);
    }

    boxVar = document.getElementById("p1WinMessage");
    if(boxVar != undefined){
        boxVar.parentNode.removeChild(boxVar);
    }

    boxVar = document.getElementById("p2WinMessage");
    if(boxVar != undefined){
        boxVar.parentNode.removeChild(boxVar);
    }

    for(var i = 0; i < numPlayers; i++){
        boxVar = document.getElementById("p"+(i+1)+"Stats");
        if(boxVar != undefined){
            boxVar.parentNode.removeChild(boxVar);
        }
    }
    inPostGame = false;
    buildCharacterSelect();
}

function checkAllButtons(){

}
