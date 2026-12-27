class AddEvidenceAndCopingToAppraisals < ActiveRecord::Migration[8.1]
  def change
    add_column :appraisals, :additional_evidence, :text
    add_column :appraisals, :coping_statement, :text
  end
end
