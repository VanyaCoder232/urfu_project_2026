export const EvidenceManager = {
    isEvidenceJournalShowed: false,

    // Данные для отображения улик в виде сетки:
    START_X: 210,
    START_Y: 140,
    NUM_OF_COLUMNS: 3,
    NUM_OF_ROWS: 2,
    COLUMN_PADDING_X: 30,
    ROW_PADDING_Y: 30, // Исправлено имя свойства
    ELEMENT_SIZE_X: 400,
    ELEMENT_SIZE_Y: 300,
    ScrollTargetRow: 0,
    currentEvidences: [],

    async addNewEvidence(evidence) {
        if (!this.currentEvidences.includes(evidence)) {
            this.currentEvidences.push(evidence);
        }
        console.log(this.currentEvidences);
    },

    async showJournal(runtime) {
        if (globalThis.GameStateContext.currentState === "real") {
            console.log("Журнал открыт");
            runtime.objects.EvidenceJournal.getFirstInstance().isVisible = true;
            await this.showEvidences(runtime);
            this.isEvidenceJournalShowed = true;
        }
    },

    async showEvidences(runtime) {
        if (this.currentEvidences.length !== 0) {
            let startIndex = this.ScrollTargetRow * this.NUM_OF_COLUMNS;
            // Исправлен расчет конечного индекса
            let endIndex = Math.min(
                this.currentEvidences.length - 1,
                startIndex + (this.NUM_OF_COLUMNS * this.NUM_OF_ROWS) - 1
            );

            // Исправлено условие цикла: i <= endIndex
            for (let i = startIndex; i <= endIndex; i++) {
                // Относительный индекс элемента на текущей странице (от 0 до 5)
                let relativeIndex = i - startIndex;
                let col = relativeIndex % this.NUM_OF_COLUMNS;
                let row = Math.floor(relativeIndex / this.NUM_OF_COLUMNS);

                let targetX = this.START_X + (col * (this.ELEMENT_SIZE_X + this.COLUMN_PADDING_X));
                let targetY = this.START_Y + (row * (this.ELEMENT_SIZE_Y + this.ROW_PADDING_Y));

                let evidence = runtime.objects.Evidence.createInstance("UI", targetX, targetY);
                evidence.setAnimation(this.currentEvidences[i].pictureForJournal);
                evidence.moveToTop();
            }
            console.log("Улики открыты");
        }
    },

    async hideJournal(runtime) {
        console.log("Журнал скрыт");
        runtime.objects.EvidenceJournal.getAllInstances().forEach(i => i.isVisible = false);
        await this.hideEvidences(runtime);
        this.isEvidenceJournalShowed = false;
    },

    async hideEvidences(runtime) {
        // Исправлено: for...of вместо for...in для получения самих экземпляров
        for (let evidence of runtime.objects.Evidence.getAllInstances()) {
            evidence.destroy();
        }
        console.log("Улики скрыты");
    },

    // Добавлен параметр runtime
    async changeScrollTargetRow(runtime, delta) {
        if (globalThis.GameStateContext.currentState === "real") {
            await this.hideEvidences(runtime);

            // Максимальный сдвиг с учетом видимых строк
            let totalRows = Math.ceil(this.currentEvidences.length / this.NUM_OF_COLUMNS);
            let maxScrollRow = Math.max(0, totalRows - this.NUM_OF_ROWS);

            let newScrollTargetRow = this.ScrollTargetRow + delta;
            if (newScrollTargetRow > maxScrollRow) {
                newScrollTargetRow = maxScrollRow;
            }
            if (newScrollTargetRow < 0) {
                newScrollTargetRow = 0;
            }

            this.ScrollTargetRow = newScrollTargetRow;
            await this.showEvidences(runtime);
        }
    }
};

// Все типы улик, возможные в игре 
export const EvidenceTypes = { 
    "cabinet_bloodOnTheFloor" : { 
        "name" : "Кровь на полу кабинета", 
        "description" : "Странная загустевшая кровь на полу кабинета, возможно хозяина особняка", "pictureForJournal" : "cabinet_bloodOnTheFloor" ,
    }, 
}