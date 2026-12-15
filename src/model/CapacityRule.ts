export class CapacityRule {
    id: number;
    min_age_months: number;
    max_age_months: number;
    max_children_per_educator: number;

    constructor(id: number, min_age_months: number, max_age_months: number, max_children_per_educator: number) {
        this.id = id;
        this.min_age_months = min_age_months;
        this.max_age_months = max_age_months;
        this.max_children_per_educator = max_children_per_educator;
    }
}
