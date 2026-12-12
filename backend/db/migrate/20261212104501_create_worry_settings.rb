class CreateWorrySettings < ActiveRecord::Migration[8.1]
  def change
    create_table :worry_settings do |t|
      t.string :worry_time, null: false, default: "18:00"
      t.integer :worry_duration_minutes, null: false, default: 30

      t.timestamps
    end
  end
end
