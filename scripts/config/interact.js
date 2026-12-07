// Менеджер состояний взаимодействия
export const InteractManager = {
    currentSequence: null, // Хранит текущий запущенный процесс (генератор)

    // Единый метод, вызываемый из Event Sheet при нажатии клавиши E
    async handleInteractKey(runtime) {
        // Если игрок в мире снов (бой/платформер), взаимодействия реального мира не запускаем
        // if (globalThis.GameStateContext && globalThis.GameStateContext.currentState !== "real") {
        //     return;
        // }

        // 1. Если диалог или взаимодействие уже запущены — продвигаем его дальше
        if (this.currentSequence) {
            await this.tryInteract(runtime, null);
            return true; // Клавиша E занята диалогом
        }


        const player = runtime.objects.PlayerBox?.getFirstInstance();
        if (!player) return;

        const INTERACT_RADIUS = 64;
        let closestObj = null;
        let minDist = INTERACT_RADIUS;
        let objCategory = null; // "door" или "entity"

        // Двери ищем только в реальном мире
        if (globalThis.GameStateContext?.currentState === "real" && runtime.objects.Door) {
            for (const door of runtime.objects.Door.getAllInstances()) {
                const dist = Math.hypot(player.x - door.x, player.y - door.y);
                if (dist <= minDist) {
                    minDist = dist;
                    closestObj = door;
                    objCategory = "door";
                }
            }
        }

        // Интерактивные сущности (Entity) ищем в обоих мирах
        if (runtime.objects.Entity) {
            for (const entity of runtime.objects.Entity.getAllInstances()) {
                const dist = Math.hypot(player.x - entity.x, player.y - entity.y);
                if (dist <= minDist) {
                    minDist = dist;
                    closestObj = entity;
                    objCategory = "entity";
                }
            }
        }


        // Выполняем переход в дверь или взаимодействие с Entity
        if (objCategory === "door" && closestObj) {
            runtime.globalVars.IsEntityInteractionActive = true;
            runtime.globalVars.IsValidPlayerMoving = false;
            const targetLayout = closestObj.instVars.targetLayout;
            const targetDoorId = closestObj.instVars.targetDoorId;

            if (targetLayout && globalThis.GameStateContext) {
                globalThis.GameStateContext.goToRoom(targetLayout, targetDoorId);
                

            } else {
                console.error("У объекта Door не заполнена переменная targetLayout!", closestObj);
            }
            runtime.globalVars.IsEntityInteractionActive = false;
            runtime.globalVars.IsValidPlayerMoving = true;

            return true;
        } else if (objCategory === "entity" && closestObj) {
            await this.tryInteract(runtime, closestObj);
            return true;

        }
        // Рядом нет ни дверей, ни сущностей — клавиша E свободна (можно стрелять)

        return false;

    },

    startCutscene(runtime, actionName) {
        if (this.currentSequence || !actionName) return;

        let generator = null;
        if (InteractActions[actionName]) {
            generator = InteractActions[actionName](runtime, null);
        } else if (globalThis.PlotManager?.scriptData[actionName]) {
            generator = globalThis.PlotManager.playScene(runtime, actionName);
        }

        if (generator) {
            runtime.globalVars.IsEntityInteractionActive = true;
            runtime.globalVars.IsValidPlayerMoving = false;

            this.currentSequence = generator;
            const next = this.currentSequence.next();
            if (next.done) {
                this.currentSequence = null;
                runtime.globalVars.IsEntityInteractionActive = false;
                runtime.globalVars.IsValidPlayerMoving = true;
            }
        }
    },


    // Обработка конкретной сущности Entity по её переменной type
    async tryInteract(runtime, entity) {
        if (this.currentSequence) {
            const next = this.currentSequence.next();
            if (next.done) {
                this.currentSequence = null;
                runtime.globalVars.IsEntityInteractionActive = false;
                runtime.globalVars.IsValidPlayerMoving = true;
            }
            return;
        }

        if (!entity || !entity.instVars) return;

        const actionName = entity.instVars.type;

        let generator = null;

        // 1. Сначала ищем в старом InteractActions (для обратной совместимости)
        if (InteractActions[actionName]) {
            generator = InteractActions[actionName](runtime, entity);
        } 
        // 2. Если там нет — ищем сцену в JSON через PlotManager!
        else if (globalThis.PlotManager?.scriptData[actionName]) {
            generator = globalThis.PlotManager.playScene(runtime, actionName);
        }

        if (generator) {
            runtime.globalVars.IsEntityInteractionActive = true;
            runtime.globalVars.IsValidPlayerMoving = false;

            this.currentSequence = generator;
            const next = this.currentSequence.next();
            if (next.done) {
                this.currentSequence = null;
                runtime.globalVars.IsEntityInteractionActive = false;
                runtime.globalVars.IsValidPlayerMoving = true;
            }
        }
    }
};

// Функции-генераторы (function*) управления сценами и диалогами
export const InteractActions = {
    // Осмотр кровати в комнате ГГ (по второму нажатию E переносит в мир снов)
    "bed": function* (runtime, entity) {

        showDialoguePanel(runtime, "top", "Ваша кровать. Выглядит помятой после бессонной ночи.");
        if (globalThis.DreamManager){
            // Проверка на то, последний ли сон.
            if (globalThis.DreamManager.nextValidDream >= globalThis.DreamManager.listOfDreams.length ){
            showDialoguePanel(runtime, "bottom", "Похоже, мне уже невозможно будет уснуть");
            yield; // Ждем следующего нажатия E
            closeDialoguePanel(runtime);
            // Остались сны.
            } else {
                // Если сон доступен.
                if (globalThis.DreamManager.isValidToDream){
                    showDialoguePanel(runtime, "bottom", "Нажмите E еще раз, чтобы лечь спать и погрузиться в мир снов...");
                    yield; // Ждем следующего нажатия E
                    closeDialoguePanel(runtime);
                    if (globalThis.GameStateContext) {
                        globalThis.GameStateContext.changeWorld("dream");
                    }
                // Если сон НЕ доступен.
                } else {
                    showDialoguePanel(runtime, "bottom", "Похоже, что-то надо сделать ещё, прежде чем лечь спать.");
                    yield; // Ждем следующего нажатия E
                    closeDialoguePanel(runtime);
                }
                
            }
        }
    },

    // Триггер немедленного перехода в мир снов
    "switcherToDreamWorld": function* (runtime, entity) {
        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("dream");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
    },
    
    "switcherToRealWorld1": function* (runtime,entity){
        console.log("switcherToRealWorld1 launched");
        showDialoguePanel(runtime, "bottom", "Что-то странное виднеется в этой темноте");
        yield;
        closeDialoguePanel(runtime)

        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("real");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
        // showDialoguePanel(runtime,"bottom", "бррр... Господи, приснится же такое... Ладно, пора на работу.")
        // yield;
        // closeDialoguePanel(runtime)

    },
    
    "switcherToRealWorld2": function* (runtime,entity){
        showDialoguePanel(runtime, "bottom", "Нечто изменилось в этом мире, но стало теплее. Это темнота стала приятней?");
        yield;

        closeDialoguePanel(runtime)
        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("real");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
        
        // showDialoguePanel(runtime,"bottom", "Опять нужно вставать на работу. Интересно, почему мне снится один и тот же сон, но... почему-то другой.")
        // yield;
        // closeDialoguePanel(runtime)
        
    },

    "switcherToRealWorld3": function* (runtime,entity){
        showDialoguePanel(runtime, "bottom", "Зачем ты убил нас при штурме здания?");
        yield;

        showDialoguePanel(runtime, "bottom", " -Простите, я не хотел, это была случайность.");
        yield;

        showDialoguePanel(runtime, "bottom", "СЛУЧАЙНОСТЬ... да... случайность, легко говорить об этом. тебе ещё сниятся кошмары?");
        yield;

        showDialoguePanel(runtime, "bottom", "-Да, к сожалению, и похоже, что до конца моих дней.");
        yield;

        showDialoguePanel(runtime, "bottom", "Так тебе и надо, никчёмный шериф, не способный нормально выполнять свою работу.");
        yield;

        showDialoguePanel(runtime, "bottom", "-Я знаю, но мне самому не приятно.");
        yield;

        showDialoguePanel(runtime, "bottom", "Вдруг всю комнату озарил яркий свет. Снова он. Что ж. Пора снова в этот мир кошмаров. Как будто что-то изменится");
        yield;
        closeDialoguePanel(runtime)
        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("real");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
        
    },
    
    "switcherToRealWorld_wrong" : function* (runtime,entity){
        showDialoguePanel(runtime, "bottom", "Ты не там ищешь, глупец. Только упав на дно ты найдёшь то, что ищешь.");
        yield;
        closeDialoguePanel(runtime)
    },

    // Сюжетный диалог осмотра стола/улики, плавно переходящий в битву мира снов
    "testOpenerDialogue": function* (runtime, entity) {
        showDialoguePanel(runtime, "top", "Вы осматриваете странный алтарь в комнате детектива...");
        showDialoguePanel(runtime, "bottom", "Кажется, этот предмет связывает реальность и кошмары.");
        yield;

        showDialoguePanel(runtime, "top", "Границы реальности начинают стремительно размываться...");
        showDialoguePanel(runtime, "bottom", "Глаза закрываются сами собой. Вы засыпаете...");
        yield;

        closeDialoguePanel(runtime);

        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("dream");
        }
    },
    "cabinet_desk": function* (runtime, entity) {
        showDialoguePanel(runtime, "top", "Массивный дубовый стол. Бумаги разбросаны в спешке.");
        showDialoguePanel(runtime, "bottom", "Среди черновиков лежит обгоревший конверт с печатью.");
        yield; // Ждем второго нажатия E для закрытия

        closeDialoguePanel(runtime);
    },

    // Осмотр книжного шкафа в кабинете
    "cabinet_bookshelf": function* (runtime, entity) {
        showDialoguePanel(runtime, "top", "Высокий книжный шкаф, забитый старыми архивами.");
        showDialoguePanel(runtime, "bottom", "На корешках вытиснены даты десятилетней давности.");
        yield;

        closeDialoguePanel(runtime);
    },

    // Осмотр лужи крови в кабинете (улика)
    "cabinet_bloodOnTheFloor" : function*(runtime,entity){
        showDialoguePanel(runtime, "bottom" , "Странная запёкшаяся кровь, возможно хозяина.");
        globalThis.EvidenceManager.addNewEvidence(globalThis.EvidenceTypes.cabinet_bloodOnTheFloor)
        yield;

        closeDialoguePanel(runtime)
    }
};

// Вспомогательные функции отрисовки UI панелей
function showDialoguePanel(runtime, position, text) {
    const isTop = position === "top";
    const panel = runtime.objects[isTop ? "DialogPanelTop" : "DialogPanelBottom"]?.getFirstInstance();
    const txtObj = runtime.objects[isTop ? "DialogTextTop" : "DialogTextBottom"]?.getFirstInstance();

    if (panel) panel.isVisible = true;
    if (txtObj) {
        txtObj.isVisible = true;
        txtObj.text = text;
    }
}

function closeDialoguePanel(runtime) {
    const panelTop = runtime.objects["DialogPanelTop"]?.getFirstInstance();
    const panelBottom = runtime.objects["DialogPanelBottom"]?.getFirstInstance();
    const txtTop = runtime.objects["DialogTextTop"]?.getFirstInstance();
    const txtBottom = runtime.objects["DialogTextBottom"]?.getFirstInstance();

    if (panelTop) panelTop.isVisible = false;
    if (panelBottom) panelBottom.isVisible = false;
    if (txtTop) txtTop.text = "";
    if (txtBottom) txtBottom.text = "";
}
