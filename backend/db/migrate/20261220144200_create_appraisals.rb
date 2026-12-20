class CreateAppraisals < ActiveRecord::Migration[8.1]
  def change
    create_table :appraisals do |t|
      t.references :user, null: false, foreign_key: true
      t.text :situation, null: false
      t.text :automatic_appraisal, null: false
      t.string :emotion, null: false
      t.integer :initial_intensity
      t.integer :review_intensity
      t.string :status, null: false, default: "pending"
      t.string :classification
      t.string :fact_response
      t.text :reappraisal
      t.string :reappraisal_prompt_used
      t.references :linked_worry, foreign_key: { to_table: :worries, on_delete: :nullify }
      t.datetime :completed_at

      t.timestamps
    end

    add_index :appraisals, [ :user_id, :status ]
    add_index :appraisals, [ :user_id, :created_at ]
  end
end
