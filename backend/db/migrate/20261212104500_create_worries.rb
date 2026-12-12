class CreateWorries < ActiveRecord::Migration[8.1]
  def change
    create_table :worries do |t|
      t.text :content, null: false
      t.string :status, null: false, default: "pending"
      t.string :category
      t.datetime :completed_at

      t.timestamps
    end

    add_index :worries, :status
    add_index :worries, :created_at
  end
end
