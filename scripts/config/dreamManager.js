export const DreamManager = { 
    isValidToDream : false, // Переменная-флаг для возможности перехода в мир снов. Изменять извне.

    listOfDreams : ["Макет 2", "dream2", "dream3"], // Название макетов снов.
    
    // Названия макетов, где игрок проснётся после прохождения соответствующего сна.
    listOfLayoutsWhereWakeUp : ["daive_room", "daive_room", "daive_room"], 

    nextValidDream : 0, // Индекс сна в списке, который будет запущен при вызове (Уснул - запустили такой-то) + индекс макета, где игрок проснётся 

    isDreamLaunched : false,

    async launchDream (runtime) {
        if (isValidToDream) {
            if (this.listOfDreams[nextValidDream]){
                // 1. Программный переход на Макет 2 (Сюрреалистичные хитбоксы)
                if (runtime.layout.name !== this.listOfDreams[nextValidDream]) {
                    runtime.goToLayout(this.listOfDreams[nextValidDream]);
                    this.isDreamLaunched = true;
                }
            } else {
                console.error ("Макет не найден.");
            }  
        } else {
            console.log ("Сон не доступен.");
        }
    },
    async goOutFromDream (runtime) {
        if (isDreamLaunched) {
            if (this.listOfLayoutsWhereWakeUp[[nextValidDream]] 
             && this.listOfLayoutsWhereWakeUp[[nextValidDream]] !== "") {
                if (runtime.layout.name !== this.listOfLayoutsWhereWakeUp[nextValidDream]) {
                    runtime.goToLayout(
                        this.listOfLayoutsWhereWakeUp[nextValidDream]
                    );
                    this.isDreamLaunched = false;
                    this.isValidToDream = false;
                    this.nextValidDream +=1;
                }
            } else {
                console.error ("Ошибка. Имя макета, где вы проснётесь не указано. Вы проснётесь в комнате детектива")
            }
        } else {
            console.error ("Ошибка. Сон не запущен");
        }
    },
}