// Менеджер состояний взаимодействия
export const InteractManager = {
    currentSequence: null, // Хранит текущий запущенный процесс (генератор)

    // Единый метод, вызываемый из Event Sheet при нажатии клавиши E
    async handleInteractKey(runtime) {
        if (this.currentSequence) {
            await this.tryInteract(runtime, null);
            return true;
        }

        const player = runtime.objects.PlayerBox ? runtime.objects.PlayerBox.getFirstInstance() : null;
        if (!player) return false;

        const INTERACT_RADIUS = 64;
        let closestObj = null;
        let minDist = INTERACT_RADIUS;
        let objCategory = null;

        // Двери ищем только в реальном мире
        const isRealWorld = globalThis.GameStateContext && globalThis.GameStateContext.currentState === "real";
        if (isRealWorld && runtime.objects.Door) {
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

        return false;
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
        let action = InteractActions[actionName];

        // Если действие — одна из 20 улик (clue_01 ... clue_20)
        if (!action && globalThis.EvidenceTypes && globalThis.EvidenceTypes[actionName]) {
            const clueData = globalThis.EvidenceTypes[actionName];
            action = function* (rt) {
                showDialoguePanel(rt, "top", `${clueData.name} (${clueData.location})`);
                showDialoguePanel(rt, "bottom", `${clueData.description}\nПервоначальный вывод: ${clueData.initialConclusion}`);
                if (globalThis.EvidenceManager) {
                    globalThis.EvidenceManager.addNewEvidence(clueData);
                }
                yield;
                closeDialoguePanel(rt);
            };
        }

        if (action) {
            runtime.globalVars.IsEntityInteractionActive = true;
            runtime.globalVars.IsValidPlayerMoving = false;

            this.currentSequence = action(runtime, entity);
            const next = this.currentSequence.next();
            if (next.done) {
                this.currentSequence = null;
                runtime.globalVars.IsEntityInteractionActive = false;
                runtime.globalVars.IsValidPlayerMoving = true;
            }
        } else {
            console.warn(`Действие "${actionName}" не найдено ни в InteractActions, ни в EvidenceTypes!`);
        }
    }
};
// Функции-генераторы (function*) управления сценами и диалогами
export const InteractActions = {
    "bed": function* (runtime, entity) {
        showDialoguePanel(runtime, "top", "Ваша кровать. Выглядит помятой после бессонной ночи.");
        if (globalThis.DreamManager) {
            if (globalThis.DreamManager.nextValidDream >= globalThis.DreamManager.listOfDreams.length) {
                showDialoguePanel(runtime, "bottom", "Похоже, мне уже невозможно будет уснуть");
                yield;
                closeDialoguePanel(runtime);
            } else {
                if (globalThis.DreamManager.isValidToDream) {
                    showDialoguePanel(runtime, "bottom", "Нажмите E еще раз, чтобы лечь спать и погрузиться в мир снов...");
                    yield;
                    closeDialoguePanel(runtime);
                    if (globalThis.GameStateContext) {
                        globalThis.GameStateContext.changeWorld("dream");
                    }
                } else {
                    showDialoguePanel(runtime, "bottom", "Похоже, что-то надо сделать ещё, прежде чем лечь спать.");
                    yield;
                    closeDialoguePanel(runtime);
                }
            }
        }
    },

    "switcherToDreamWorld": function* (runtime, entity) {
        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("dream");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
    },

    "switcherToRealWorld1": function* (runtime, entity) {
        console.log("switcherToRealWorld1 launched");
        showDialoguePanel(runtime, "bottom", "Что-то странное виднеется в этой темноте");
        yield;
        closeDialoguePanel(runtime);

        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("real");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
    },

    "switcherToRealWorld2": function* (runtime, entity) {
        showDialoguePanel(runtime, "bottom", "Нечто изменилось в этом мире, но стало теплее. Это темнота стала приятней?");
        yield;
        closeDialoguePanel(runtime);

        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("real");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
    },

    "switcherToRealWorld3": function* (runtime, entity) {
        showDialoguePanel(runtime, "bottom", "Зачем ты убил нас при штурме здания?");
        yield;

        showDialoguePanel(runtime, "bottom", " -Простите, я не хотел, это была случайность.");
        yield;

        showDialoguePanel(runtime, "bottom", "СЛУЧАЙНОСТЬ... да... случайность, легко говорить об этом. тебе ещё снятся кошмары?");
        yield;

        showDialoguePanel(runtime, "bottom", "-Да, к сожалению, и похоже, что до конца моих дней.");
        yield;

        showDialoguePanel(runtime, "bottom", "Так тебе и надо, никчёмный шериф, не способный нормально выполнять свою работу.");
        yield;

        showDialoguePanel(runtime, "bottom", "-Я знаю, но мне самому не приятно.");
        yield;

        showDialoguePanel(runtime, "bottom", "Вдруг всю комнату озарил яркий свет. Снова он. Что ж. Пора снова в этот мир кошмаров. Как будто что-то изменится");
        yield;
        closeDialoguePanel(runtime);

        if (globalThis.GameStateContext) {
            globalThis.GameStateContext.changeWorld("real");
        } else {
            console.error("Глобальный GameStateContext не инициализирован!");
        }
    },

    "switcherToRealWorld_wrong": function* (runtime, entity) {
        showDialoguePanel(runtime, "bottom", "Ты не там ищешь, глупец. Только упав на дно ты найдёшь то, что ищешь.");
        yield;
        closeDialoguePanel(runtime);
    },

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
        yield;
        closeDialoguePanel(runtime);
    },

    "cabinet_bookshelf": function* (runtime, entity) {
        showDialoguePanel(runtime, "top", "Высокий книжный шкаф, забитый старыми архивами.");
        showDialoguePanel(runtime, "bottom", "На корешках вытиснены даты десятилетней давности.");
        yield;
        closeDialoguePanel(runtime);
    },

    "archive_shelf": function* (runtime, entity) {
        showDialoguePanel(runtime, "top", "Пыльный архивный стеллаж.");
        showDialoguePanel(runtime, "bottom", "Здесь хранятся старые чертежи особняка и папки за 1996 год.");
        yield;
        closeDialoguePanel(runtime);
    },

    "liza_brown_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "liza_brown", entity);
        } else {
            showDialoguePanel(runtime, "top", "Лиза Браун:");
            showDialoguePanel(runtime, "bottom", "Детектив, я всё ещё не могу поверить в то, что случилось в кабинете.");
            yield;
            closeDialoguePanel(runtime);
        }
    },

    "peter_doyle_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "peter_doyle", entity);
        } else {
            showDialoguePanel(runtime, "top", "Питер Дойл:");
            showDialoguePanel(runtime, "bottom", "Я просто убирался в хозяйственном крыле, мистер Дейв. К кабинету я не подходил.");
            yield;
            closeDialoguePanel(runtime);
        }
    },

    "eleanor_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "eleanor", entity);
        } else {
            showDialoguePanel(runtime, "top", "Управляющая Элеанор:");
            showDialoguePanel(runtime, "bottom", "Осторожнее у окна, я уже порезалась, когда собирала крупные осколки.");
            yield;
            if (globalThis.EvidenceManager) {
                globalThis.EvidenceManager.verifyEvidence("clue_09");
            }
            closeDialoguePanel(runtime);
        }
    },

    "dwyer_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "dwyer", entity);
        } else {
            showDialoguePanel(runtime, "top", "Начальник охраны Двайер:");
            showDialoguePanel(runtime, "bottom", "Мой табельный пистолет был передан в кабинет под роспись. Проверьте журнал.");
            yield;
            if (globalThis.EvidenceManager) {
                globalThis.EvidenceManager.verifyEvidence("clue_07");
            }
            closeDialoguePanel(runtime);
        }
    },

    "morris_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "morris", entity);
        } else {
            showDialoguePanel(runtime, "top", "Доктор Моррис:");
            showDialoguePanel(runtime, "bottom", "Эта записка касается вечернего приёма лекарств для пациента в гостевом крыле.");
            yield;
            if (globalThis.EvidenceManager) {
                globalThis.EvidenceManager.verifyEvidence("clue_08");
            }
            closeDialoguePanel(runtime);
        }
    },

    "hale_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "hale", entity);
        } else {
            showDialoguePanel(runtime, "top", "Хейл:");
            showDialoguePanel(runtime, "bottom", "Это всего лишь черновик реструктуризации активов фонда, к исчезновению Гранта он отношения не имеет.");
            yield;
            closeDialoguePanel(runtime);
        }
    },

    "grant_interact": function* (runtime, entity) {
        if (globalThis.DialogueManager && globalThis.DialogueManager.interactWith) {
            yield* globalThis.DialogueManager.interactWith(runtime, "grant", entity);
        } else {
            showDialoguePanel(runtime, "top", "Грант:");
            showDialoguePanel(runtime, "bottom", "Ты наконец сложил все части головоломки, детектив. Вспомни штурм 1996 года.");
            yield;
            closeDialoguePanel(runtime);
        }
    }
};

// Вспомогательные функции отрисовки UI панелей
function showDialoguePanel(runtime, position, text) {
    const isTop = position === "top";
    const panelObj = runtime.objects[isTop ? "DialogPanelTop" : "DialogPanelBottom"];
    const txtObjType = runtime.objects[isTop ? "DialogTextTop" : "DialogTextBottom"];
    const panel = panelObj ? panelObj.getFirstInstance() : null;
    const txtObj = txtObjType ? txtObjType.getFirstInstance() : null;

    if (panel) panel.isVisible = true;
    if (txtObj) {
txtObj.isVisible = true;
txtObj.text = text;
}
}
function closeDialoguePanel(runtime) {
const panelTop = runtime.objects["DialogPanelTop"] ? runtime.objects["DialogPanelTop"].getFirstInstance() : null;
const panelBottom = runtime.objects["DialogPanelBottom"] ? runtime.objects["DialogPanelBottom"].getFirstInstance() : null;
const txtTop = runtime.objects["DialogTextTop"] ? runtime.objects["DialogTextTop"].getFirstInstance() : null;
const txtBottom = runtime.objects["DialogTextBottom"] ? runtime.objects["DialogTextBottom"].getFirstInstance() : null;
if (panelTop) panelTop.isVisible = false;
if (panelBottom) panelBottom.isVisible = false;
if (txtTop) txtTop.text = "";
if (txtBottom) txtBottom.text = "";
}