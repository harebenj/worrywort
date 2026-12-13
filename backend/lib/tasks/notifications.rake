namespace :notifications do
  desc "Send due Worry Period Web Push reminders"
  task send_worry_reminders: :environment do
    sent = WorryPushService.dispatch_due_reminders
    puts "[#{Time.current.iso8601}] Worry Period reminder check complete: dispatched=#{sent}"
  ensure
    ActiveRecord::Base.connection_pool.disconnect!
  end
end
