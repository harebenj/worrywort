class WorryPushService
  class MissingVapidConfigError < StandardError; end

  def self.vapid_config
    public_key = ENV["VAPID_PUBLIC_KEY"].presence ||
                 Rails.application.credentials.dig(:vapid, :public_key).presence
    private_key = ENV["VAPID_PRIVATE_KEY"].presence ||
                  Rails.application.credentials.dig(:vapid, :private_key).presence
    subject = ENV["VAPID_SUBJECT"].presence ||
              Rails.application.credentials.dig(:vapid, :subject).presence ||
              "mailto:notifications@worrywort.app"

    return nil if public_key.blank? || private_key.blank?

    {
      subject: subject,
      public_key: public_key,
      private_key: private_key
    }
  end

  def self.public_key
    vapid_config&.dig(:public_key)
  end

  def self.send_to_subscription(subscription, payload)
    config = vapid_config
    raise MissingVapidConfigError, "VAPID keys are not configured" if config.nil?

    WebPush.payload_send(
      message: payload.to_json,
      endpoint: subscription.endpoint,
      p256dh: subscription.p256dh,
      auth: subscription.auth,
      vapid: config
    )
    true
  rescue WebPush::ExpiredSubscription, WebPush::InvalidSubscription => e
    Rails.logger.info("Removing expired Web Push subscription #{subscription.id}: #{e.message}")
    subscription.destroy
    false
  rescue StandardError => e
    Rails.logger.warn("Web Push delivery failed for subscription #{subscription.id}: #{e.class}: #{e.message}")
    false
  end

  def self.send_test_notification(user)
    payload = {
      title: "Worrywort notifications active",
      body: "You’ll receive a reminder here when your Worry Period starts.",
      url: "/worry-period",
      tag: "worrywort-test"
    }

    sent = 0
    user.push_subscriptions.find_each do |subscription|
      sent += 1 if send_to_subscription(subscription, payload)
    end
    sent
  end

  def self.send_worry_period_reminder(user, setting)
    local_today = Time.current.in_time_zone(setting.time_zone_object).to_date
    pending_count = user.worries.where(status: "pending").due_on_or_before(local_today).count
    count_label = if pending_count.zero?
      "You have 0 worries waiting."
    elsif pending_count == 1
      "You have 1 worry waiting."
    else
      "You have #{pending_count} worries waiting."
    end

    payload = {
      title: "Time for your Worry Period",
      body: "Your #{setting.worry_duration_minutes}-minute session is ready. #{count_label}",
      url: "/worry-period?autostart=1",
      tag: "worry-period-#{setting.user_id}"
    }

    user.push_subscriptions.find_each do |subscription|
      send_to_subscription(subscription, payload)
    end
  end

  def self.dispatch_due_reminders(now = Time.current)
    return 0 if vapid_config.nil?

    dispatched = 0
    WorrySetting.where(push_enabled: true).includes(user: :push_subscriptions).find_each do |setting|
      next if setting.user.push_subscriptions.empty?

      should_send = false
      setting.with_lock do
        next unless setting.due_for_notification?(now)

        local_today = now.in_time_zone(setting.time_zone_object).to_date
        setting.update_columns(last_notified_on: local_today)
        should_send = true
      end

      if should_send
        Rails.logger.info("WorryPushService: sending Worry Period reminder to user=#{setting.user_id}")
        send_worry_period_reminder(setting.user, setting)
        dispatched += 1
      end
    end

    dispatched
  end
end
