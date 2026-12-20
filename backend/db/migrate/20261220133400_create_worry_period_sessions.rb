class CreateWorryPeriodSessions < ActiveRecord::Migration[8.1]
  def change
    create_table :worry_period_sessions do |t|
      t.references :user, null: false, foreign_key: true
      t.date :session_date, null: false
      t.integer :duration_minutes, null: false, default: 30
      t.integer :resolved_count, null: false, default: 0
      t.integer :faded_count, null: false, default: 0
      t.integer :broken_down_count, null: false, default: 0
      t.string :grounding_activity
      t.datetime :completed_at, null: false

      t.timestamps
    end

    add_index :worry_period_sessions, [ :user_id, :session_date ]
    add_index :worry_period_sessions, [ :user_id, :completed_at ]
  end
end
