UPDATE warranty_coverages SET start_basis = 'CUSTOM' WHERE start_date <> '' AND start_date <> (SELECT purchase_date FROM appliances WHERE appliances.id = warranty_coverages.appliance_id);
