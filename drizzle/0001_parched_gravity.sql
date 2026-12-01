ALTER TABLE `appliances` ADD `purchase_date_verified` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `warranty_coverages` ADD `is_estimate` integer DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE `warranty_coverages` ADD `start_basis` text DEFAULT 'PURCHASE' NOT NULL;--> statement-breakpoint
ALTER TABLE `warranty_coverages` ADD `standard_months` integer DEFAULT 0 NOT NULL;