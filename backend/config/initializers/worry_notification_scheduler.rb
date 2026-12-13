Rails.application.config.after_initialize do
  scheduler_enabled = (defined?(Rails::Server) || ENV["ENABLE_NOTIFICATION_SCHEDULER"] == "true") &&
                      !Rails.env.test? &&
                      ENV["ENABLE_NOTIFICATION_SCHEDULER"] != "false"

  if scheduler_enabled && !@worry_scheduler_started
    @worry_scheduler_started = true
    $stdout.sync = true

    Thread.new do
      Rails.logger.info("WorryNotificationScheduler started (30s interval)")
      loop do
        sleep 30
        begin
          Rails.application.executor.wrap do
            ActiveRecord::Base.connection_pool.with_connection do
              WorryPushService.dispatch_due_reminders
            end
          end
        rescue StandardError => e
          Rails.logger.error("WorryNotificationScheduler error: #{e.class}: #{e.message}")
        end
      end
    end
  end
end
