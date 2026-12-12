class AddPushNotifications < ActiveRecord::Migration[8.1]
  def change
    create_table :push_subscriptions do |t|
      t.references :user, null: false, foreign_key: true
      t.text :endpoint, null: false
      t.string :p256dh, null: false
      t.string :auth, null: false
      t.string :user_agent

      t.timestamps
    end

    add_index :push_subscriptions, :endpoint, unique: true

    add_column :worry_settings, :timezone, :string, null: false, default: "America/New_York"
    add_column :worry_settings, :push_enabled, :boolean, null: false, default: true
    add_column :worry_settings, :last_notified_on, :date
  end
end
