namespace :notifications do
  desc "Send due Worry Period Web Push reminders"
  task send_worry_reminders: :environment do
    sent = WorryPushService.dispatch_due_reminders
    puts "Dispatched reminders for #{sent} user(s)."
  end
end
