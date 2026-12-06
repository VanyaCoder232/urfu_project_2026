export const EvidenceManager = {
    isEvidenceJournalShowed: false,
    START_X: 210,
    START_Y: 140,
    NUM_OF_COLUMNS: 3,
    NUM_OF_ROWS: 2,
    COLUMN_PADDING_X: 30,
    ROW_PADDING_Y: 30,
    ELEMENT_SIZE_X: 400,
    ELEMENT_SIZE_Y: 300,
    ScrollTargetRow: 0,
    currentEvidences: [],
    selectedEvidenceKey: null,

    async addNewEvidence(evidence) {
        if (!evidence) {
            console.warn("Попытка добавить пустую улику!");
            return;
        }
        if (!this.currentEvidences.includes(evidence)) {
            this.currentEvidences.push(evidence);
            console.log(`Улика добавлена: ${evidence.name}. Всего: ${this.currentEvidences.length}`);
        }
    },

    // Пометка улики как проверенной (открывает «Настоящее значение» в журнале)
    verifyEvidence(evidenceKey) {
        const ev = EvidenceTypes[evidenceKey];
        if (ev) {
            ev.isVerified = true;
            console.log(`Улика проверена: ${ev.name}`);
        }
    },

    async showJournal(runtime) {
        if (globalThis.GameStateContext.currentState === "real") {
            const journal = runtime.objects.EvidenceJournal?.getFirstInstance();
            if (journal) {
                journal.isVisible = true;
                journal.moveToTop();
            }
            this.selectedEvidenceKey = null;
            await this.showEvidences(runtime);
            this.isEvidenceJournalShowed = true;
        }
    },

    async showEvidences(runtime) {
        await this.hideEvidences(runtime);

        if (this.currentEvidences.length === 0) return;

        const startIndex = this.ScrollTargetRow * this.NUM_OF_COLUMNS;
        const endIndex = Math.min(
            this.currentEvidences.length - 1,
            startIndex + (this.NUM_OF_COLUMNS * this.NUM_OF_ROWS) - 1
        );

        for (let i = startIndex; i <= endIndex; i++) {
            const evData = this.currentEvidences[i];
            const relativeIndex = i - startIndex;
            const col = relativeIndex % this.NUM_OF_COLUMNS;
            const row = Math.floor(relativeIndex / this.NUM_OF_COLUMNS);

            const targetX = this.START_X + (col * (this.ELEMENT_SIZE_X + this.COLUMN_PADDING_X));
            const targetY = this.START_Y + (row * (this.ELEMENT_SIZE_Y + this.ROW_PADDING_Y));

            const evidenceSprite = runtime.objects.Evidence.createInstance("UI", targetX, targetY);
            evidenceSprite.instVars.EvidenceType = evData.id;

            try {
                evidenceSprite.setAnimation(evData.pictureForJournal);
            } catch (e) {
                console.warn(`Анимация "${evData.pictureForJournal}" не найдена у объекта Evidence, используется Default.`);
            }
            evidenceSprite.moveToTop();
        }
    },

    // Вызывается при клике ЛКМ по спрайту Evidence в журнале
    selectEvidence(runtime, evidenceKey) {
        const ev = EvidenceTypes[evidenceKey];
        if (!ev) return;

        this.selectedEvidenceKey = evidenceKey;

        const panelBottom = runtime.objects.DialogPanelBottom?.getFirstInstance();
        const txtBottom = runtime.objects.DialogTextBottom?.getFirstInstance();

        if (panelBottom && txtBottom) {
            panelBottom.isVisible = true;
            panelBottom.moveToTop();
            txtBottom.isVisible = true;
            txtBottom.moveToTop();

            const statusBlock = ev.isVerified
                ? `[ПРОВЕРЕНО] Истинное значение: ${ev.trueMeaning}`
                : `[ПЕРВОНАЧАЛЬНЫЙ ВЫВОД]: ${ev.initialConclusion} (Как проверить: ${ev.howToCheck})`;

            txtBottom.text = `${ev.name} (${ev.location})\n${ev.description}\n${statusBlock}`;
        }
    },

    async hideJournal(runtime) {
        runtime.objects.EvidenceJournal?.getAllInstances().forEach(i => i.isVisible = false);
        await this.hideEvidences(runtime);

        const panelBottom = runtime.objects.DialogPanelBottom?.getFirstInstance();
        const txtBottom = runtime.objects.DialogTextBottom?.getFirstInstance();
        if (panelBottom) panelBottom.isVisible = false;
        if (txtBottom) txtBottom.text = "";

        this.isEvidenceJournalShowed = false;
        this.selectedEvidenceKey = null;
    },

    async hideEvidences(runtime) {
        if (!runtime.objects.Evidence) return;
        for (const evidence of runtime.objects.Evidence.getAllInstances()) {
            evidence.destroy();
        }
    },

    async changeScrollTargetRow(runtime, delta) {
        if (globalThis.GameStateContext.currentState !== "real" || !this.isEvidenceJournalShowed) return;

        const totalRows = Math.ceil(this.currentEvidences.length / this.NUM_OF_COLUMNS);
        const maxScrollRow = Math.max(0, totalRows - this.NUM_OF_ROWS);

        let newScrollTargetRow = this.ScrollTargetRow + delta;
        newScrollTargetRow = Math.max(0, Math.min(maxScrollRow, newScrollTargetRow));

        if (newScrollTargetRow !== this.ScrollTargetRow) {
            this.ScrollTargetRow = newScrollTargetRow;
            await this.showEvidences(runtime);
        }
    }
};

// Все 20 улик игры
export const EvidenceTypes = {
    "clue_01": {
        id: "clue_01",
        name: "Улика 01. Кровь на ковре",
        location: "Кабинет Гранта",
        description: "Пятна на полу возле стола; на первый взгляд — следы тяжёлого ранения.",
        initialConclusion: "Хозяин был смертельно ранен именно здесь.",
        trueMeaning: "Кровь принадлежит Гранту, но её количество и расположение не доказывают смертельного ранения; часть следов оставлена для инсценировки.",
        howToCheck: "Сопоставить площадь пятна, отсутствие убедительного продолжения кровотечения и следы искусственного распределения.",
        pictureForJournal: "clue_01",
        isVerified: false
    },
    "clue_02": {
        id: "clue_02",
        name: "Улика 02. Разбитое окно",
        location: "Кабинет",
        description: "Осколки разбросаны около рамы, часть лежит снаружи.",
        initialConclusion: "Убийца проник в кабинет снаружи.",
        trueMeaning: "Повреждение было частью инсценировки; направление осколков не соответствует простому взлому.",
        howToCheck: "Осмотреть раму и осколки, сравнить с показаниями тех, кто видел окно до происшествия.",
        pictureForJournal: "clue_02",
        isVerified: false
    },
    "clue_03": {
        id: "clue_03",
        name: "Улика 03. Пустая кобура",
        location: "Шкаф в кабинете",
        description: "Кобура с отметкой службы безопасности.",
        initialConclusion: "Убийца — охранник.",
        trueMeaning: "Кобура указывает на доступ к оружию, но не подтверждает выстрел или убийство.",
        howToCheck: "Проверить журнал выдачи оружия, само оружие и данные осмотра.",
        pictureForJournal: "clue_03",
        isVerified: false
    },
    "clue_04": {
        id: "clue_04",
        name: "Улика 04. Опрокинутый стул",
        location: "Кабинет",
        description: "Стул лежит на боку; рядом разбросаны бумаги.",
        initialConclusion: "В кабинете произошла борьба.",
        trueMeaning: "Часть предметов расположена так, чтобы создать видимость столкновения.",
        howToCheck: "Сравнить положение стула с пылевыми следами и независимыми показаниями.",
        pictureForJournal: "clue_04",
        isVerified: false
    },
    "clue_05": {
        id: "clue_05",
        name: "Улика 05. Показания о теле",
        location: "Допросы в холле",
        description: "Один свидетель говорит, что видел тело; второй — только одежду; третий — пустую комнату.",
        initialConclusion: "Один из свидетелей намеренно лжёт.",
        trueMeaning: "В темноте, шуме и панике никто не может достоверно подтвердить, что видел лицо Гранта после события.",
        howToCheck: "Сопоставить время, освещение, точку обзора и другие показания.",
        pictureForJournal: "clue_05",
        isVerified: false
    },
    "clue_06": {
        id: "clue_06",
        name: "Улика 06. Следы обуви Питера",
        location: "Служебный коридор возле кухни",
        description: "Следы похожи на обувь Питера Дойла.",
        initialConclusion: "Питер мог пройти к кабинету и вынести тело.",
        trueMeaning: "Питер пользовался проходом раньше, чтобы украсть ценный предмет.",
        howToCheck: "Найти пропавший предмет, проверить время и сравнить следы с грязью в хозяйственной части.",
        pictureForJournal: "clue_06",
        isVerified: false
    },
    "clue_07": {
        id: "clue_07",
        name: "Улика 07. Пистолет Двайера",
        location: "Кабинет",
        description: "Оружие с отметкой службы безопасности.",
        initialConclusion: "Двайер мог выстрелить в Гранта.",
        trueMeaning: "Двайер передал оружие в кабинет, но использование оружия при исчезновении не подтверждено.",
        howToCheck: "Сопоставить серийный номер, журнал выдачи и результаты осмотра.",
        pictureForJournal: "clue_07",
        isVerified: false
    },
    "clue_08": {
        id: "clue_08",
        name: "Улика 08. Записка доктора Моррис",
        location: "Гостевая комната",
        description: "В записке — время приёма препарата и фраза «после девяти будет поздно».",
        initialConclusion: "Доктор планировала отравление.",
        trueMeaning: "Записка относится к медицинским назначениям другому человеку.",
        howToCheck: "Изучить журнал назначений, упаковку лекарства и показания пациента.",
        pictureForJournal: "clue_08",
        isVerified: false
    },
    "clue_09": {
        id: "clue_09",
        name: "Улика 09. Кровь на одежде управляющей",
        location: "Комната персонала",
        description: "На рукаве Элеанор — кровяные следы.",
        initialConclusion: "Она была рядом с жертвой во время нападения.",
        trueMeaning: "Кровь попала на одежду после того, как Элеанор разбирала разбитое стекло.",
        howToCheck: "Найти повязку, проверить характер пореза и время её действий.",
        pictureForJournal: "clue_09",
        isVerified: false
    },
    "clue_10": {
        id: "clue_10",
        name: "Улика 10. Изменённый финансовый отчёт",
        location: "Библиотека",
        description: "В отчёте указаны переводы по распоряжению Гранта.",
        initialConclusion: "Грант мог присваивать деньги фонда.",
        trueMeaning: "Отчёт изменён, чтобы создать впечатление незаконных переводов.",
        howToCheck: "Сопоставить со второй копией, выпиской и бухгалтерской книгой.",
        pictureForJournal: "clue_10",
        isVerified: false
    },
    "clue_11": {
        id: "clue_11",
        name: "Улика 11. Дубликат соглашения",
        location: "Портфель Хейла",
        description: "Соглашение предусматривает передачу активов после обвинения Гранта.",
        initialConclusion: "Хейл мог иметь мотив убить хозяина.",
        trueMeaning: "Документ подтверждает подготовку финансовой схемы, но не убийство.",
        howToCheck: "Сравнить подпись, копии у Бентона и записи встреч со Слоуном.",
        pictureForJournal: "clue_11",
        isVerified: false
    },
    "clue_12": {
        id: "clue_12",
        name: "Улика 12. Запись автоответчика",
        location: "Кабинет секретаря",
        description: "Несколько человек обсуждают передачу документов и срок до утра.",
        initialConclusion: "Участники могли обсуждать убийство.",
        trueMeaning: "Разговор относится к передаче финансовых документов, а не напрямую к убийству.",
        howToCheck: "Восстановить полный контекст записи, проверить даты и движение денег.",
        pictureForJournal: "clue_12",
        isVerified: false
    },
    "clue_13": {
        id: "clue_13",
        name: "Улика 13. Отсутствие тела",
        location: "Особняк, весь маршрут",
        description: "Тело Гранта нигде не найдено.",
        initialConclusion: "Тело вынесли через скрытый выход.",
        trueMeaning: "Отсутствие тела было частью плана: Грант не погибал.",
        howToCheck: "Сопоставить показания, следы переноски и отсутствие подтверждённого маршрута.",
        pictureForJournal: "clue_13",
        isVerified: false
    },
    "clue_14": {
        id: "clue_14",
        name: "Улика 14. Старый план особняка",
        location: "Архив",
        description: "На чертеже указан проход, отсутствующий на новом плане.",
        initialConclusion: "По проходу могли вынести тело.",
        trueMeaning: "Проход позволяет незаметно перемещаться по зданию.",
        howToCheck: "Найти следы движения книжного шкафа, свежую пыль и отпечатки внутри коридора.",
        pictureForJournal: "clue_14",
        isVerified: false
},
"clue_15": {
id: "clue_15",
name: "Улика 15. Запись видеонаблюдения",
location: "Помещение охраны",
description: "На VHS-кассете видны коридоры; часть записи повторяется.",
initialConclusion: "Двайер отключил камеры, чтобы скрыть убийство.",
trueMeaning: "Запись изменена, но это не доказывает причастность Двайера к исчезновению Гранта.",
howToCheck: "Сравнить с другой кассетой, журналом системы и планом прохода.",
pictureForJournal: "clue_15",
isVerified: false
},
"clue_16": {
id: "clue_16",
name: "Улика 16. Личные вещи Гранта",
location: "Скрытая комната",
description: "Запасная одежда, записи, документы и фотографии.",
initialConclusion: "Кто-то использовал комнату как убежище.",
trueMeaning: "Грант подготовил комнату заранее, чтобы скрываться внутри особняка.",
howToCheck: "Найти записи с его голосом, подпись и свежие следы использования комнаты.",
pictureForJournal: "clue_16",
isVerified: false
},
"clue_17": {
id: "clue_17",
name: "Улика 17. Фотография семьи",
location: "Кабинет Гранта",
description: "На фото женщина и двое детей; есть дата на обороте.",
initialConclusion: "Это может быть семья хозяина.",
trueMeaning: "Это семья, погибшая во время штурма 1996 года.",
howToCheck: "Сопоставить дату с газетной вырезкой и служебным отчётом.",
pictureForJournal: "clue_17",
isVerified: false
},
"clue_18": {
id: "clue_18",
name: "Улика 18. Служебный отчёт",
location: "Архив особняка",
description: "Документ описывает штурм и результаты внутренней проверки.",
initialConclusion: "Грант интересовался действиями полиции.",
trueMeaning: "Он много лет собирал документы о гибели семьи и судьбе Дейва.",
howToCheck: "Сравнить с официальной версией дела и другими личными документами.",
pictureForJournal: "clue_18",
isVerified: false
},
"clue_19": {
id: "clue_19",
name: "Улика 19. Письмо с именем Дейва",
location: "Скрытая комната",
description: "Упоминаются перевод детектива, служебное расследование и обстоятельства операции.",
initialConclusion: "Неизвестный специально собирал информацию о герое.",
trueMeaning: "Письмо подготовлено Грантом, чтобы направить Дейва к особняку.",
howToCheck: "Сопоставить с личными записями Гранта и материалами о семье.",
pictureForJournal: "clue_19",
isVerified: false
},
"clue_20": {
id: "clue_20",
name: "Улика 20. Запись Гранта",
location: "Скрытая комната",
description: "На кассете говорится о погибшей семье и о том, что виновный продолжает жить.",
initialConclusion: "Грант одержим местью.",
trueMeaning: "Мотив мести связан с гибелью семьи во время операции Дейва.",
howToCheck: "Сопоставить запись с фотографией, отчётом и прямым признанием Гранта.",
pictureForJournal: "clue_20",
isVerified: false
}
};