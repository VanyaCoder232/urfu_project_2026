export const DreamManager = { 
    isValidToDream : true, // Переменная-флаг для возможности перехода в мир снов. Изменять извне.
    // TODO проверить все сны и сделать переключение пока - всегда true - чтобы тестировать и потом переключать

    listOfDreams : ["Макет 2", "dream2", "dream3"], // Название макетов снов.
    
    // Названия макетов, где игрок проснётся после прохождения соответствующего сна.
    listOfLayoutsWhereWakeUp : ["daive_room", "daive_room", "daive_room"], 

    nextValidDream : 0, // Индекс сна в списке, который будет запущен при вызове (Уснул - запустили такой-то) + индекс макета, где игрок проснётся 


    async launchDream (runtime) {
        if (this.isValidToDream) {
            if (this.listOfDreams[this.nextValidDream]){
                // 1. Программный переход на Макет снов (Сюрреалистичные хитбоксы)
                if (runtime.layout.name !== this.listOfDreams[this.nextValidDream]) {
                    runtime.goToLayout(this.listOfDreams[this.nextValidDream]);
                }
            } else {
                console.error ("Макет не найден.");
            }  
        } else {
            console.log ("Сон не доступен.");
        }
    },
    async goOutFromDream (runtime) {
        if (
            //globalThis.GameStateContext?.currentState === "dream"
            true) {
            if (this.listOfLayoutsWhereWakeUp[this.nextValidDream] !== "") {
                if (runtime.layout.name !== this.listOfLayoutsWhereWakeUp[this.nextValidDream]) {
                    runtime.goToLayout(
                        this.listOfLayoutsWhereWakeUp[this.nextValidDream]
                    );
                    // Изменять на false после прохождения сна. 
                    this.isValidToDream = true;
                    this.nextValidDream +=1;
                    console.log ("Выход из сна осуществлён. Индекс следующего сна:" + this.nextValidDream);
                }
            } else {
                console.error ("Ошибка. Имя макета, где вы проснётесь не указано. Вы проснётесь в комнате детектива")
            }
        } else {
            console.error ("Ошибка. Сон не запущен");
        }
    },
}