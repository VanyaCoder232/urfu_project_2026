export const PlotManager = {

    scriptData: {}, // Сюда загрузится распарсенный JSON

    chapterIndex : 0,
    stepIndexInScene: 0,
    currentSceneId: "",
    chaptersFileNames : [
            "chapter0.json",
            "chapter1.json",
            "chapter2.json",
            "chapter3.json",
            "chapter4.json",
            "chapter5.json",
            "chapter6.json",
            "chapter7.json",
            "chapter8.json",
            "chapter9.json",
    ],


    // 2. Реестр функций, которые можно вызывать из JSON через step.type === "func"
    scriptFunctions: {
        changeWorld: (nameWorld) => globalThis.GameStateContext?.changeWorld(nameWorld),
        // addEvidence: (runtime, args) => globalThis.EvidenceManager?.addNewEvidence(globalThis.EvidenceTypes[args.id]),
        unlockDream: () => { if (globalThis.DreamManager) globalThis.DreamManager.isValidToDream = true; }
    },

    // 1. Загрузка JSON напрямую из папки Files в Construct 3
    async loadChapter(runtime, index) {
        const fileName = this.chaptersFileNames[index];
        if (!fileName) return;
        this.scriptData = await runtime.assets.fetchJson(fileName);
        this.chapterIndex = index;
    },

    // 3. Проверка условий шага
    checkCondition(step) {
        const flags = globalThis.GameStateContext?.flags || {};
        if (step.ifFlag && !flags[step.ifFlag]) return false;
        if (step.ifNotFlag && flags[step.ifNotFlag]) return false;
        return true;
    },



    // 4. Генератор проигрывания сцены
    *playScene(runtime, sceneId) {
        const steps = this.scriptData[sceneId];
        if (!steps) {
            console.error(`Сцена "${sceneId}" не найдена в JSON!`);
            return;
        }

        for (const step of steps) {
            if (!this.checkCondition(step)) continue;

            switch (step.type) {
                case "say":
                    showDialoguePanel(runtime, step.pos || "bottom", step.text);
                    yield; // Ждём нажатия E
                    break;

                case "func":
                    const fn = this.scriptFunctions[step.name];
                    if (fn) {
                        fn(runtime, step.args || {});
                    } else {
                        console.warn(`Функция "${step.name}" не зарегистрирована в PlotManager!`);
                    }
                    break; // Обязательный break!

                case "setFlag":
                    if (globalThis.GameStateContext) {
                        globalThis.GameStateContext.flags[step.key] = step.value;
                    }
                    break;

                case "goto":
                    yield* this.playScene(runtime, step.scene);
                    return;
            }
        }

        closeDialoguePanel(runtime);
    }
};